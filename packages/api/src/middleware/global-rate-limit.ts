/**
 * Global Rate Limit Middleware
 * Provides default rate limiting for all API endpoints with plan and scope awareness
 *
 * Features:
 * - Unlimited rate limiting when billing disabled (self-hosted instances)
 * - Plan-based multipliers: FREE (1x), STARTER (10x), PRO (100x)
 * - Scope-based multipliers: READ (2x), WRITE (1x), ADMIN (1x)
 * - Automatic fallback to IP-based limiting for public endpoints
 * - Comprehensive error handling with fail-open behavior
 */

import type { MiddlewareHandler } from 'hono';
import { RATE_LIMITS, isBillingEnabled } from '@pixflare/config';
import { RateLimitError } from '@/lib/errors';
import { createLogger } from '@/lib/logger';
import { checkRateLimit } from '@/lib/rate-limit';
import { getEffectiveRateLimit } from '@/lib/rate-limit-utils';
import { getClientIp } from '@/lib/request-utils';
import type { RouterContext } from '@/lib/router';
import { getPrimaryScope } from '@/middleware/rate-limiter';

/**
 * Creates a global rate limit middleware for API routes
 *
 * This middleware should be applied to all authenticated API routes (e.g., `/v1/*`)
 * and will automatically:
 * - Skip rate limiting for self-hosted instances (billing disabled)
 * - Apply dynamic limits based on user's plan tier and API key scope
 * - Fall back to IP-based limiting for unauthenticated requests
 * - Set proper rate limit headers on all responses
 *
 * @returns Middleware handler for global rate limiting
 */
export function createGlobalRateLimitMiddleware(): MiddlewareHandler<RouterContext> {
  return async (c, next) => {
    const logger = createLogger({ operation: 'globalRateLimit' });

    // Check if billing is enabled
    if (!isBillingEnabled(c.env)) {
      // Self-hosted instance with billing disabled - unlimited rate limits
      logger.debug('Billing disabled, skipping rate limiting');
      return next();
    }

    try {
      // Try to get auth context
      const auth = c.get('auth');

      if (auth) {
        // Authenticated request - apply plan + scope based limits
        const scope = getPrimaryScope(auth.scopes);
        const db = c.get('db');

        // Calculate effective limit: base × plan multiplier × scope multiplier
        const effectiveLimit = await getEffectiveRateLimit(
          RATE_LIMITS.defaults.authenticated,
          auth.owner,
          scope,
          db,
          c.env.KV_CACHE,
          c.env
        );

        const key = `ratelimit:global:${auth.owner}:${scope}`;
        const result = await checkRateLimit(
          c.env.KV_CACHE,
          key,
          effectiveLimit,
          RATE_LIMITS.cdn.window
        );

        // Set rate limit headers
        c.header('X-RateLimit-Limit', String(result.limit));
        c.header('X-RateLimit-Remaining', String(result.remaining));
        c.header('X-RateLimit-Reset', String(result.resetAt));

        if (!result.allowed) {
          const secondsUntilReset = Math.ceil((result.resetAt - Date.now()) / 1000);

          logger.warn('Global rate limit exceeded for authenticated user', {
            owner: auth.owner,
            scope,
            limit: result.limit,
            resetAt: result.resetAt,
          });

          c.header('Retry-After', String(secondsUntilReset));

          throw new RateLimitError(
            `Too many requests. Please try again in ${secondsUntilReset} seconds.`
          );
        }

        logger.debug('Global rate limit check passed', {
          owner: auth.owner,
          scope,
          limit: result.limit,
          remaining: result.remaining,
        });
      } else {
        // Unauthenticated request - apply IP-based limiting
        const clientIp = getClientIp(c);
        const key = `ratelimit:global:public:${clientIp}`;

        const result = await checkRateLimit(
          c.env.KV_CACHE,
          key,
          RATE_LIMITS.defaults.public,
          RATE_LIMITS.publicEndpoint.window
        );

        // Set rate limit headers
        c.header('X-RateLimit-Limit', String(result.limit));
        c.header('X-RateLimit-Remaining', String(result.remaining));
        c.header('X-RateLimit-Reset', String(result.resetAt));

        if (!result.allowed) {
          const secondsUntilReset = Math.ceil((result.resetAt - Date.now()) / 1000);

          logger.warn('Global rate limit exceeded for public IP', {
            ip: clientIp,
            limit: result.limit,
            resetAt: result.resetAt,
          });

          c.header('Retry-After', String(secondsUntilReset));

          throw new RateLimitError(
            `Too many requests. Please try again in ${secondsUntilReset} seconds.`
          );
        }

        logger.debug('Global rate limit check passed for public request', {
          ip: clientIp,
          limit: result.limit,
          remaining: result.remaining,
        });
      }
    } catch (error) {
      // If error is already a RateLimitError, rethrow it
      if (error instanceof RateLimitError) {
        throw error;
      }

      // Otherwise, log and continue (fail-open)
      logger.error('Global rate limit check failed, allowing request', error);
    }

    await next();
  };
}
