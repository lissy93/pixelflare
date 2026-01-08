/**
 * Rate Limit Utilities
 * Helper functions for calculating dynamic rate limits based on user plan tiers and API key scopes
 */

import type { KVNamespace } from '@cloudflare/workers-types';
import { users } from '@database';
import { eq } from 'drizzle-orm';
import {
  RATE_LIMITS,
  type PlanTier,
  type SubscriptionStatus,
  isBillingEnabled,
  isInGracePeriod,
  isSubscriptionActive,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import type { Database } from './db';
import { createLogger } from './logger';

/**
 * API key scopes that affect rate limiting
 */
export type RateLimitScope = 'read' | 'write' | 'admin';

interface CachedPlanData {
  planTier: PlanTier;
  cachedAt: number;
}

/**
 * Get plan tier multiplier for rate limits
 * @param planTier - User's plan tier
 * @returns Multiplier value (1x for free, 10x for starter, 100x for pro)
 */
export function getPlanMultiplier(planTier: PlanTier | null | undefined): number {
  switch (planTier) {
    case 'pro':
      return RATE_LIMITS.planMultipliers.pro;
    case 'starter':
      return RATE_LIMITS.planMultipliers.starter;
    case 'free':
    default:
      return RATE_LIMITS.planMultipliers.free;
  }
}

/**
 * Get scope multiplier for rate limits
 * Read operations get 2x multiplier, write operations get 1x
 * @param scope - API key scope (read, write, or admin)
 * @returns Multiplier value (2x for read, 1x for write/admin)
 */
export function getScopeMultiplier(scope: RateLimitScope | null | undefined): number {
  switch (scope) {
    case 'read':
      return RATE_LIMITS.scopeMultipliers.read;
    case 'write':
      return RATE_LIMITS.scopeMultipliers.write;
    case 'admin':
      return RATE_LIMITS.scopeMultipliers.admin;
    default:
      // Default to write scope (most restrictive) for safety
      return RATE_LIMITS.scopeMultipliers.write;
  }
}

/**
 * Get user's plan tier with KV caching to avoid repeated DB queries
 * @param owner - User identifier
 * @param db - Database instance
 * @param kv - KV namespace for caching
 * @param env - Environment variables
 * @returns Plan tier or null if not found/billing disabled
 */
async function getCachedPlanTier(
  owner: string,
  db: Database,
  kv: KVNamespace,
  env: Env
): Promise<PlanTier | null> {
  const logger = createLogger({ operation: 'getCachedPlanTier', owner });

  // If billing is not enabled, return null (will use base limits)
  if (!isBillingEnabled(env)) {
    logger.debug('Billing disabled, skipping plan tier lookup');
    return null;
  }

  try {
    // Try to get from cache first
    const cacheKey = `ratelimit:plan:${owner}`;

    try {
      const cached = await kv.get<CachedPlanData>(cacheKey, { type: 'json' });

      if (cached && cached.planTier) {
        logger.debug('Plan tier cache hit', { planTier: cached.planTier });
        return cached.planTier;
      }
    } catch (cacheError) {
      // KV read failed - log and continue to DB query
      logger.warn('Failed to read from KV cache, querying database', {
        error: cacheError instanceof Error ? cacheError.message : String(cacheError),
      });
    }

    // Cache miss - query database
    logger.debug('Plan tier cache miss, querying database');
    const userRecord = await db.select().from(users).where(eq(users.owner, owner)).limit(1);

    if (userRecord.length === 0) {
      logger.warn('User not found in database');
      return null;
    }

    const user = userRecord[0];
    let planTier = (user.plan_tier || 'free') as PlanTier;

    // Handle subscription status and grace periods (same logic as usage-limits.ts)
    if (
      planTier !== 'free' &&
      !isSubscriptionActive(user.subscription_status as SubscriptionStatus)
    ) {
      if (isInGracePeriod(user.subscription_current_period_end)) {
        logger.debug('User in grace period, maintaining current plan', {
          plan: planTier,
          periodEnd: user.subscription_current_period_end,
        });
        // Keep current plan during grace period
      } else {
        // Grace period expired, downgrade to free
        logger.debug('Grace period expired, using free plan', {
          originalPlan: planTier,
          periodEnd: user.subscription_current_period_end,
        });
        planTier = 'free';
      }
    }

    // Cache the result (fail silently if KV write fails)
    try {
      await kv.put(
        cacheKey,
        JSON.stringify({ planTier, cachedAt: Date.now() } as CachedPlanData),
        { expirationTtl: RATE_LIMITS.cache.planTierTtl }
      );
      logger.debug('Plan tier cached', { planTier });
    } catch (cacheWriteError) {
      // KV write failed - log but continue (plan tier is still valid)
      logger.warn('Failed to cache plan tier in KV', {
        error: cacheWriteError instanceof Error ? cacheWriteError.message : String(cacheWriteError),
      });
    }

    return planTier;
  } catch (error) {
    logger.error('Failed to get plan tier, falling back to free', error);
    return null; // Fall back to free tier on error (most restrictive for safety)
  }
}

/**
 * Calculate effective rate limit based on user's plan tier and API key scope
 * @param baseLimit - Base rate limit for free tier with write scope
 * @param owner - User identifier
 * @param scope - API key scope (read, write, or admin)
 * @param db - Database instance
 * @param kv - KV namespace for caching
 * @param env - Environment variables
 * @returns Effective rate limit (base limit × plan multiplier × scope multiplier)
 */
export async function getEffectiveRateLimit(
  baseLimit: number,
  owner: string,
  scope: RateLimitScope | null | undefined,
  db: Database,
  kv: KVNamespace,
  env: Env
): Promise<number> {
  const logger = createLogger({ operation: 'getEffectiveRateLimit', owner, scope });

  const planTier = await getCachedPlanTier(owner, db, kv, env);
  const planMultiplier = getPlanMultiplier(planTier);
  const scopeMultiplier = getScopeMultiplier(scope);
  const effectiveLimit = baseLimit * planMultiplier * scopeMultiplier;

  logger.debug('Calculated effective rate limit', {
    baseLimit,
    planTier: planTier || 'free',
    scope: scope || 'write',
    planMultiplier,
    scopeMultiplier,
    effectiveLimit,
  });

  return effectiveLimit;
}
