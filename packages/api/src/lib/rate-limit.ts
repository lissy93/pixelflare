/**
 * Pixelflare CDN - Rate Limiting
 *
 * KV-based rate limiting for uploads and CDN requests.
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

/**
 * Check rate limit using token bucket algorithm
 * Implements fail-open behavior: allows requests if KV operations fail
 * This prevents cascading failures and maintains availability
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

  try {
    // Get current count and expiration
    const current = await kv.get<RateLimitData>(key, { type: 'json' });

    if (!current || current.resetAt < now) {
      // Window expired or doesn't exist - create new
      const ttl = Math.max(RATE_LIMIT_MIN_TTL_SECONDS, Math.ceil(windowMs / 1000));

      try {
        await kv.put(key, JSON.stringify({ count: 1, resetAt }), { expirationTtl: ttl });
      } catch (putError) {
        // KV put failed - log but continue (fail-open)
        logger.error('Failed to write rate limit data to KV, allowing request', putError);
        // Return optimistic result - allow the request
        return {
          allowed: true,
          limit,
          remaining: limit - 1,
          resetAt,
        };
      }

      return {
        allowed: true,
        limit,
        remaining: limit - 1,
        resetAt,
      };
    }

    // Window still active
    const newCount = current.count + 1;

    if (newCount > limit) {
      // Rate limit exceeded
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

    // Update count
    const ttl = Math.max(RATE_LIMIT_MIN_TTL_SECONDS, Math.ceil((current.resetAt - now) / 1000));

    try {
      await kv.put(key, JSON.stringify({ count: newCount, resetAt: current.resetAt }), {
        expirationTtl: ttl,
      });
    } catch (putError) {
      // KV put failed - log but continue (fail-open)
      logger.error('Failed to update rate limit count in KV, allowing request', putError);
      // Return optimistic result - allow the request
      return {
        allowed: true,
        limit,
        remaining: limit - newCount,
        resetAt: current.resetAt,
      };
    }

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
