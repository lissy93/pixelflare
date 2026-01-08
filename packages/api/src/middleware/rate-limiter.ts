/**
 * Rate Limiting Middleware
 * Reusable middleware for applying rate limits to routes with scope support
 */

import type { MiddlewareHandler, Context } from 'hono';
import { RateLimitError } from '@/lib/errors';
import { createLogger } from '@/lib/logger';
import { checkRateLimit } from '@/lib/rate-limit';
import { type RateLimitScope } from '@/lib/rate-limit-utils';
import { getClientIp } from '@/lib/request-utils';
import type { RouterContext } from '@/lib/router';

export interface RateLimitConfig {
  /** Maximum requests allowed in the window (can be static number or async function for dynamic limits) */
  limit: number | ((c: Context<RouterContext>) => Promise<number>);
  /** Time window in milliseconds */
  windowMs: number;
  /** Key prefix for KV storage (e.g., 'ratelimit:public') */
  keyPrefix: string;
  /** Custom key generator function (optional) */
  keyGenerator?: (c: Context<RouterContext>) => string;
  /** Whether to include scope in rate limit key (default: false) */
  includeScopeInKey?: boolean;
}

/**
 * Determine the most permissive scope from an array of scopes
 * Read > Write > Admin (read is 2x, others are 1x)
 * @param scopes - Array of scope strings from auth context
 * @returns The primary scope for rate limiting
 */
export function getPrimaryScope(scopes: string[] | undefined): RateLimitScope {
  if (!scopes || scopes.length === 0) {
    return 'write'; // Default to write (most restrictive) for safety
  }

  // Check for admin scope first
  if (scopes.includes('admin')) {
    return 'admin';
  }

  // Check for read scope (most permissive for rate limiting)
  if (scopes.includes('read')) {
    return 'read';
  }

  // Default to write scope
  return 'write';
}

/**
 * Create a rate limiting middleware with comprehensive header support
 *
 * Features:
 * - Supports both static and dynamic (async function) limits
 * - Always sets rate limit headers (X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset)
 * - Adds Retry-After header on 429 responses
 * - Logs rate limit hits for monitoring
 *
 * @example Static limit
 * ```typescript
 * router.use('*', createRateLimitMiddleware({
 *   limit: 60,
 *   windowMs: 60_000,
 *   keyPrefix: 'ratelimit:public'
 * }));
 * ```
 *
 * @example Dynamic limit with plan/scope support
 * ```typescript
 * router.use('*', createRateLimitMiddleware({
 *   limit: async (c) => {
 *     const auth = c.get('auth');
 *     const scope = getPrimaryScope(auth.scopes);
 *     return await getEffectiveRateLimit(1000, auth.owner, scope, c.get('db'), c.env.KV_CACHE, c.env);
 *   },
 *   windowMs: 60_000,
 *   keyPrefix: 'ratelimit:api',
 *   includeScopeInKey: true
 * });
 * ```
 */
export function createRateLimitMiddleware(
  config: RateLimitConfig
): MiddlewareHandler<RouterContext> {
  return async (c, next) => {
    const logger = createLogger({ operation: 'rateLimitMiddleware', keyPrefix: config.keyPrefix });

    // Generate rate limit key
    let key: string;
    if (config.keyGenerator) {
      key = config.keyGenerator(c);
    } else {
      // Default key generation
      try {
        const auth = c.get('auth');
        if (auth) {
          // Authenticated request
          const scope = config.includeScopeInKey ? getPrimaryScope(auth.scopes) : null;
          key = scope
            ? `${config.keyPrefix}:${auth.owner}:${scope}`
            : `${config.keyPrefix}:${auth.owner}`;
        } else {
          // Public/unauthenticated request - use IP
          key = `${config.keyPrefix}:${getClientIp(c)}`;
        }
      } catch {
        // Auth context not available (public endpoint) - use IP
        key = `${config.keyPrefix}:${getClientIp(c)}`;
      }
    }

    // Calculate effective limit (support both static and dynamic limits)
    const effectiveLimit =
      typeof config.limit === 'function' ? await config.limit(c) : config.limit;

    const result = await checkRateLimit(c.env.KV_CACHE, key, effectiveLimit, config.windowMs);

    // Always set rate limit headers for transparency
    c.header('X-RateLimit-Limit', String(result.limit));
    c.header('X-RateLimit-Remaining', String(result.remaining));
    c.header('X-RateLimit-Reset', String(result.resetAt));

    if (!result.allowed) {
      const secondsUntilReset = Math.ceil((result.resetAt - Date.now()) / 1000);

      // Log rate limit hit for monitoring
      logger.warn('Rate limit exceeded', {
        key,
        limit: result.limit,
        resetAt: result.resetAt,
        retryAfter: secondsUntilReset,
      });

      // Set Retry-After header (RFC 6585)
      c.header('Retry-After', String(secondsUntilReset));

      throw new RateLimitError(
        `Too many requests. Please try again in ${secondsUntilReset} seconds.`
      );
    }

    await next();
  };
}
