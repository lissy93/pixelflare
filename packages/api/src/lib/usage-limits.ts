/**
 * Usage Limits Library
 * Enforces per-user upload quotas with KV caching
 */

import type { KVNamespace } from '@cloudflare/workers-types';
import { users, images } from '@database';
import { and, eq, isNull } from 'drizzle-orm';
import {
  USAGE_LIMITS,
  type PlanTier,
  type SubscriptionStatus,
  isBillingEnabled,
  isInGracePeriod,
  isSubscriptionActive,
} from '@pixflare/config';
import type { Env, UsageLimitCheck } from '@pixflare/shared/types';
import type { Database } from './db';
import { createLogger } from './logger';
import { checkAndUpdateSponsorStatus } from './sponsor-access';

/**
 * Check if user is allowed to upload based on usage limits
 * Returns immediately with allowed=true if limits are disabled
 */
export async function checkUsageLimits(
  env: Env,
  db: Database,
  kv: KVNamespace,
  owner: string
): Promise<UsageLimitCheck> {
  const logger = createLogger({ operation: 'checkUsageLimits', owner });

  // If usage limits are disabled or billing is not configured, allow everything
  const limitsEnabled = env.USAGE_LIMITS_ENABLED === 'true';
  const billingConfigured = isBillingEnabled(env);

  if (!limitsEnabled || !billingConfigured) {
    logger.debug('Usage limits disabled or billing not configured, allowing upload', {
      limitsEnabled,
      billingConfigured,
    });
    return {
      allowed: true,
      current: 0,
      limit: null,
      percentage: 0,
      plan: 'unlimited',
    };
  }

  try {
    // Get user's plan tier from database
    const userRecord = await db.select().from(users).where(eq(users.owner, owner)).limit(1);

    if (userRecord.length === 0) {
      logger.warn('User not found, allowing upload');
      return {
        allowed: true,
        current: 0,
        limit: null,
        percentage: 0,
        plan: 'unknown',
      };
    }

    const user = userRecord[0];
    let planTier = (user.plan_tier || 'free') as PlanTier;

    // Check and update sponsor status (if enabled)
    // This will upgrade free users to sponsor plan if they're GitHub sponsors
    // or downgrade sponsor users if they're no longer sponsors
    const sponsorCheck = await checkAndUpdateSponsorStatus(env, db, kv, owner, user.authjs_user_id);
    planTier = sponsorCheck.planTier;

    // Check if billing is enabled and handle grace periods
    if (isBillingEnabled(env)) {
      // If user has a paid plan (not sponsor) but subscription is not active
      if (
        planTier !== 'free' &&
        planTier !== 'sponsor' &&
        !isSubscriptionActive(user.subscription_status as SubscriptionStatus | null)
      ) {
        // Check if they're in grace period
        if (isInGracePeriod(user.subscription_current_period_end)) {
          logger.debug('User in grace period, maintaining current plan', {
            plan: planTier,
            periodEnd: user.subscription_current_period_end,
          });
          // Keep current plan during grace period
        } else {
          // Grace period expired, downgrade to free
          logger.info('Grace period expired, enforcing free plan', {
            originalPlan: planTier,
            periodEnd: user.subscription_current_period_end,
          });
          planTier = 'free';
        }
      }
    }

    // Get plan limits
    // eslint-disable-next-line security/detect-object-injection
    const planLimits = USAGE_LIMITS.PLANS[planTier];
    const limit = planLimits.MAX_IMAGES;

    // Get current usage count (with caching)
    const current = await getCachedUsageCount(kv, db, owner);

    // Calculate usage percentage
    const percentage = Math.round((current / limit) * 100);

    // Apply grace percentage (allow 1% over limit)
    const effectiveLimit = limit * (1 + USAGE_LIMITS.GRACE_PERCENTAGE / 100);
    const allowed = current < effectiveLimit;

    logger.debug('Usage limit check completed', {
      current,
      limit,
      effectiveLimit,
      percentage,
      allowed,
      plan: planTier,
    });

    return {
      allowed,
      current,
      limit,
      percentage,
      plan: planTier,
    };
  } catch (error) {
    // On error, allow upload (fail open for robustness)
    logger.error('Usage limit check failed, allowing upload', error);
    return {
      allowed: true,
      current: 0,
      limit: null,
      percentage: 0,
      plan: 'error',
    };
  }
}

/**
 * Get usage count with KV cache fallback
 */
async function getCachedUsageCount(kv: KVNamespace, db: Database, owner: string): Promise<number> {
  const logger = createLogger({ operation: 'getCachedUsageCount', owner });

  // Try cache first
  const cacheKey = `${USAGE_LIMITS.CACHE_KEY_PREFIX}${owner}`;

  try {
    const cached = await kv.get(cacheKey);
    if (cached !== null) {
      const count = parseInt(cached, 10);
      logger.debug('Usage count cache hit', { count });
      return count;
    }
  } catch (error) {
    logger.warn('Failed to read usage count from cache', { error });
  }

  // Cache miss - query database
  logger.debug('Usage count cache miss, querying database');
  const count = await getUsageCount(db, owner);

  // Update cache (fire-and-forget)
  setCachedUsageCount(kv, owner, count).catch((error) => {
    logger.warn('Failed to cache usage count', { error });
  });

  return count;
}

/**
 * Query database for current image count
 * Only counts uploaded, non-deleted images
 */
async function getUsageCount(db: Database, owner: string): Promise<number> {
  const result = await db
    .select({ id: images.id })
    .from(images)
    .where(and(eq(images.owner, owner), eq(images.uploaded, 1), isNull(images.deleted_at)))
    .all();

  return result.length;
}

/**
 * Update usage count cache in KV
 */
async function setCachedUsageCount(kv: KVNamespace, owner: string, count: number): Promise<void> {
  const cacheKey = `${USAGE_LIMITS.CACHE_KEY_PREFIX}${owner}`;

  await kv.put(cacheKey, count.toString(), {
    expirationTtl: USAGE_LIMITS.CACHE_TTL_SECONDS,
  });
}

/**
 * Invalidate usage count cache for a user
 * Called after image upload or deletion to ensure fresh count
 */
export async function invalidateUsageCache(kv: KVNamespace, owner: string): Promise<void> {
  const logger = createLogger({ operation: 'invalidateUsageCache', owner });
  const cacheKey = `${USAGE_LIMITS.CACHE_KEY_PREFIX}${owner}`;

  try {
    await kv.delete(cacheKey);
    logger.debug('Usage cache invalidated');
  } catch (error) {
    // Non-critical failure, log and continue
    logger.warn('Failed to invalidate usage cache', { error });
  }
}

/**
 * Get usage limit info for a user (for API responses)
 * Returns current usage and limit information
 */
export async function getUsageLimitInfo(env: Env, db: Database, kv: KVNamespace, owner: string) {
  const limitsEnabled = env.USAGE_LIMITS_ENABLED === 'true';
  const billingConfigured = isBillingEnabled(env);

  if (!limitsEnabled || !billingConfigured) {
    return {
      enabled: false,
      current: 0,
      limit: null,
      percentage: 0,
      plan: 'unlimited',
      grace_percentage: 0,
    };
  }

  const check = await checkUsageLimits(env, db, kv, owner);

  return {
    enabled: true,
    current: check.current,
    limit: check.limit,
    percentage: check.percentage,
    plan: check.plan,
    grace_percentage: USAGE_LIMITS.GRACE_PERCENTAGE,
  };
}
