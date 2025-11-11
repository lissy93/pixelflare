/**
 * PixelFlare CDN - Error Handler Middleware
 *
 * Centralized error handling that catches all errors and formats responses consistently.
 */

import type { Context } from 'hono';
import type { Env } from '@pixflare/shared/types';
import type { Logger } from '@/lib/logger';
import { toApiError } from '@/lib/errors';

/**
 * Global error handler middleware
 * Catches all errors thrown in routes and formats them consistently
 */
export async function errorHandler(
  err: Error,
  c: Context<{ Bindings: Env; Variables: { logger: Logger } }>
) {
  const logger = c.get('logger');
  const apiError = toApiError(err);

  // Log the error with appropriate level
  if (apiError.statusCode >= 500) {
    // Server errors - log with full details
    logger.error('Internal server error', err, {
      path: c.req.path,
      method: c.req.method,
      statusCode: apiError.statusCode,
      code: apiError.code,
    });
  } else if (apiError.statusCode >= 400) {
    // Client errors - log as warning
    logger.warn('Client error', {
      path: c.req.path,
      method: c.req.method,
      statusCode: apiError.statusCode,
      code: apiError.code,
      message: apiError.message,
    });
  }

  // Return error response
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return c.json(apiError.toJSON(), apiError.statusCode as any);
}

/**
 * Helper to wrap async route handlers with error catching
 * This ensures all errors are caught and passed to the error handler
 */
export function asyncHandler<T extends Context>(fn: (c: T) => Promise<Response | void>) {
  return async (c: T) => {
    try {
      return await fn(c);
    } catch (error) {
      throw toApiError(error);
    }
  };
}
