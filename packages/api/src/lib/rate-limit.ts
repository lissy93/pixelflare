/**
 * Pixelflare CDN - Rate Limiting
 *
 * KV-based rate limiting with in-memory caching to reduce KV write operations.
 *
 * Strategy:
 * - Cache rate limit state in memory per key
 * - Only write to KV every N requests (default: 10)
 * - Always write when approaching limit or at window reset
 * - Reduces KV writes by ~90% while maintaining accuracy
 */

import type { KVNamespace } from '@cloudflare/workers-types';
import { RATE_LIMIT_MIN_TTL_SECONDS } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import type { Database } from './db';
import { createLogger } from './logger';
import { getEffectiveRateLimit, type RateLimitScope } from './rate-limit-utils';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

interface RateLimitData {
  count: number;
  resetAt: number;
}

interface CachedRateLimit {
  count: number;
  resetAt: number;
  lastSyncedCount: number; // Last count synced to KV
  lastSyncedAt: number; // Timestamp of last KV write
}

// In-memory cache for rate limit state (per worker instance)
// Map<key, CachedRateLimit>
const rateLimitCache = new Map<string, CachedRateLimit>();

// Write to KV every N requests (reduces KV writes by ~90%)
const SYNC_INTERVAL = 10;

// Always sync if within this percentage of the limit (e.g., 10%)
const CRITICAL_THRESHOLD = 0.1;

/**
 * Clear the rate limit cache
 * Used for testing or manual cache invalidation
 */
export function clearRateLimitCache(): void {
  rateLimitCache.clear();
}

/**
 * Clean up expired entries from cache
 * Call periodically to prevent memory leaks
 */
function cleanupExpiredCache(): void {
  const now = Date.now();
  for (const [key, cached] of rateLimitCache.entries()) {
    if (cached.resetAt < now) {
      rateLimitCache.delete(key);
    }
  }
}

/**
 * Sync cached rate limit state to KV
 */
async function syncToKV(
  kv: KVNamespace,
  key: string,
  cached: CachedRateLimit,
  logger: ReturnType<typeof createLogger>
): Promise<void> {
  const ttl = Math.max(RATE_LIMIT_MIN_TTL_SECONDS, Math.ceil((cached.resetAt - Date.now()) / 1000));

  try {
    await kv.put(key, JSON.stringify({ count: cached.count, resetAt: cached.resetAt }), {
      expirationTtl: ttl,
    });
    cached.lastSyncedCount = cached.count;
    cached.lastSyncedAt = Date.now();
  } catch (putError) {
    // KV write failed - log but continue (fail-open)
    logger.error('Failed to sync rate limit to KV, continuing with memory cache', putError);
  }
}

/**
 * Check rate limit using token bucket algorithm with in-memory caching
 * Implements fail-open behavior: allows requests if KV operations fail
 * This prevents cascading failures and maintains availability
 *
 * Caching strategy reduces KV writes by ~90%:
 * - Caches state in memory per key
 * - Only syncs to KV every N requests or when critical
 * - Maintains accuracy across worker instances via periodic syncs
 */
export async function checkRateLimit(
  kv: KVNamespace,
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const logger = createLogger({ operation: 'checkRateLimit', key });
  const now = Date.now();
  const resetAt = now + windowMs;

  // Clean up expired cache entries periodically (every ~100 requests)
  if (Math.random() < 0.01) {
    cleanupExpiredCache();
  }

  try {
    // Check memory cache first
    const cached = rateLimitCache.get(key);

    if (cached && cached.resetAt > now) {
      // Cache hit - window still active
      cached.count++;

      // Check if rate limit exceeded
      if (cached.count > limit) {
        logger.debug('Rate limit exceeded (cached)', {
          count: cached.count,
          limit,
          resetAt: cached.resetAt,
        });

        return {
          allowed: false,
          limit,
          remaining: 0,
          resetAt: cached.resetAt,
        };
      }

      // Determine if we should sync to KV
      const requestsSinceSync = cached.count - cached.lastSyncedCount;
      const remaining = limit - cached.count;
      const isApproachingLimit = remaining < limit * CRITICAL_THRESHOLD;
      const shouldSync = requestsSinceSync >= SYNC_INTERVAL || isApproachingLimit;

      // Sync to KV if needed (fire and forget for performance)
      if (shouldSync) {
        void syncToKV(kv, key, cached, logger);
      }

      return {
        allowed: true,
        limit,
        remaining,
        resetAt: cached.resetAt,
      };
    }

    // Cache miss or expired - read from KV
    const current = await kv.get<RateLimitData>(key, { type: 'json' });

    if (!current || current.resetAt < now) {
      // Window expired or doesn't exist - create new
      const newCached: CachedRateLimit = {
        count: 1,
        resetAt,
        lastSyncedCount: 0,
        lastSyncedAt: now,
      };

      // Update cache
      rateLimitCache.set(key, newCached);

      // Write to KV (fire and forget)
      void syncToKV(kv, key, newCached, logger);

      return {
        allowed: true,
        limit,
        remaining: limit - 1,
        resetAt,
      };
    }

    // Window still active - create/update cache from KV
    const newCount = current.count + 1;
    const newCached: CachedRateLimit = {
      count: newCount,
      resetAt: current.resetAt,
      lastSyncedCount: current.count,
      lastSyncedAt: now,
    };

    rateLimitCache.set(key, newCached);

    // Check if rate limit exceeded
    if (newCount > limit) {
      logger.debug('Rate limit exceeded', {
        count: newCount,
        limit,
        resetAt: current.resetAt,
      });

      return {
        allowed: false,
        limit,
        remaining: 0,
        resetAt: current.resetAt,
      };
    }

    // Sync to KV (fire and forget)
    void syncToKV(kv, key, newCached, logger);

    return {
      allowed: true,
      limit,
      remaining: limit - newCount,
      resetAt: current.resetAt,
    };
  } catch (error) {
    // KV get failed or other unexpected error - fail-open to maintain availability
    logger.error('Rate limit check failed, allowing request (fail-open behavior)', error);

    // Return permissive result to allow the request through
    return {
      allowed: true,
      limit,
      remaining: limit,
      resetAt,
    };
  }
}

/**
 * Rate limit for upload requests
 * Supports dynamic limits based on user plan tier and scope when db, env, and scope are provided
 */
export async function checkUploadRateLimit(
  kv: KVNamespace,
  owner: string,
  burstLimit: number,
  burstWindowMs: number,
  db?: Database,
  env?: Env,
  scope?: RateLimitScope
): Promise<RateLimitResult> {
  const key = scope ? `ratelimit:upload:${owner}:${scope}` : `ratelimit:upload:${owner}`;

  // Calculate effective limit based on plan tier and scope if database and env provided
  let effectiveLimit = burstLimit;
  if (db && env) {
    effectiveLimit = await getEffectiveRateLimit(burstLimit, owner, scope || 'write', db, kv, env);
  }

  return checkRateLimit(kv, key, effectiveLimit, burstWindowMs);
}

/**
 * Rate limit for CDN variant misses (per IP)
 */
export async function checkCdnRateLimit(
  kv: KVNamespace,
  ip: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const key = `ratelimit:cdn:${ip}`;
  return checkRateLimit(kv, key, limit, windowMs);
}

/**
 * Rate limit for custom transform generation (per IP)
 * Limits the total number of new custom variants an IP can generate per window
 * Cached variants bypass this check entirely in the route handler
 */
export async function checkCustomTransformRateLimit(
  kv: KVNamespace,
  ip: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const key = `ratelimit:custom:${ip}`;
  return checkRateLimit(kv, key, limit, windowMs);
}

/**
 * Rate limit for public profile endpoints (per IP)
 * Prevents enumeration attacks and excessive scraping
 */
export async function checkPublicEndpointRateLimit(
  kv: KVNamespace,
  ip: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const key = `ratelimit:public:${ip}`;
  return checkRateLimit(kv, key, limit, windowMs);
}
