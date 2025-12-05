/**
 * Usage Limits Library
 * Enforces per-user upload quotas with KV caching
 */

import type { KVNamespace } from '@cloudflare/workers-types';
import { users, images } from '@database';
import { and, eq, isNull } from 'drizzle-orm';
import { USAGE_LIMITS, type PlanTier } from '@pixflare/config';
import type { Env, UsageLimitCheck } from '@pixflare/shared/types';
import type { Database } from './db';
import { createLogger } from './logger';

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

  // If usage limits are disabled, allow everything
  const limitsEnabled = env.USAGE_LIMITS_ENABLED === 'true';
  if (!limitsEnabled) {
    logger.debug('Usage limits disabled, allowing upload');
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

    const planTier = (userRecord[0]?.plan_tier || 'free') as PlanTier;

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
async function getCachedUsageCount(
  kv: KVNamespace,
  db: Database,
  owner: string
): Promise<number> {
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
async function setCachedUsageCount(
  kv: KVNamespace,
  owner: string,
  count: number
): Promise<void> {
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
export async function getUsageLimitInfo(
  env: Env,
  db: Database,
  kv: KVNamespace,
  owner: string
) {
  const limitsEnabled = env.USAGE_LIMITS_ENABLED === 'true';

  if (!limitsEnabled) {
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
