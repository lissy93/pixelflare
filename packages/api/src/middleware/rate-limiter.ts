/**
 * Rate Limiting Middleware
 * Reusable middleware for applying rate limits to routes
 */

import type { MiddlewareHandler, Context } from 'hono';
import { RateLimitError } from '@/lib/errors';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/request-utils';
import type { RouterContext } from '@/lib/router';

export interface RateLimitConfig {
  /** Maximum requests allowed in the window */
  limit: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Key prefix for KV storage (e.g., 'ratelimit:public') */
  keyPrefix: string;
  /** Custom key generator function (optional) */
  keyGenerator?: (c: Context<RouterContext>) => string;
}

/**
 * Create a rate limiting middleware
 *
 * @example
 * ```typescript
 * router.use('*', createRateLimitMiddleware({
 *   limit: 60,
 *   windowMs: 60_000,
 *   keyPrefix: 'ratelimit:public'
 * }));
 * ```
 */
export function createRateLimitMiddleware(config: RateLimitConfig): MiddlewareHandler<RouterContext> {
  return async (c, next) => {
    const key = config.keyGenerator
      ? config.keyGenerator(c)
      : `${config.keyPrefix}:${getClientIp(c)}`;

    const result = await checkRateLimit(
      c.env.KV_CACHE,
      key,
      config.limit,
      config.windowMs
    );

    // Set rate limit headers
    c.header('X-RateLimit-Limit', String(result.limit));
    c.header('X-RateLimit-Remaining', String(result.remaining));
    c.header('X-RateLimit-Reset', String(result.resetAt));

    if (!result.allowed) {
      const secondsUntilReset = Math.ceil((result.resetAt - Date.now()) / 1000);
      throw new RateLimitError(
        `Too many requests. Please try again in ${secondsUntilReset} seconds.`
      );
    }

    await next();
  };
}
