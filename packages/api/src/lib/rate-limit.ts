/**
 * Pixelflare CDN - Rate Limiting
 *
 * KV-based rate limiting for uploads and CDN requests.
 */

import type { KVNamespace } from '@cloudflare/workers-types';
import { RATE_LIMIT_MIN_TTL_SECONDS } from '@pixflare/config';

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
 */
export async function checkRateLimit(
  kv: KVNamespace,
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const resetAt = now + windowMs;

  // Get current count and expiration
  const current = await kv.get<RateLimitData>(key, { type: 'json' });

  if (!current || current.resetAt < now) {
    // Window expired or doesn't exist - create new
    const ttl = Math.max(RATE_LIMIT_MIN_TTL_SECONDS, Math.ceil(windowMs / 1000));
    await kv.put(key, JSON.stringify({ count: 1, resetAt }), { expirationTtl: ttl });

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
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAt: current.resetAt,
    };
  }

  // Update count
  const ttl = Math.max(RATE_LIMIT_MIN_TTL_SECONDS, Math.ceil((current.resetAt - now) / 1000));
  await kv.put(key, JSON.stringify({ count: newCount, resetAt: current.resetAt }), {
    expirationTtl: ttl,
  });

  return {
    allowed: true,
    limit,
    remaining: limit - newCount,
    resetAt: current.resetAt,
  };
}

/**
 * Rate limit for upload requests
 */
export async function checkUploadRateLimit(
  kv: KVNamespace,
  owner: string,
  burstLimit: number,
  burstWindowMs: number
): Promise<RateLimitResult> {
  const key = `ratelimit:upload:${owner}`;
  return checkRateLimit(kv, key, burstLimit, burstWindowMs);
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
