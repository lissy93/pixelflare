/**
 * Pixelflare CDN - Error Handler Middleware
 *
 * Centralized error handling that catches all errors and formats responses consistently.
 */

import type { Context } from 'hono';
import type { Env } from '@pixflare/shared/types';
import { toApiError } from '@/lib/errors';
import type { Logger } from '@/lib/logger';

/**
 * Global error handler middleware
 * Catches all errors thrown in routes and formats them consistently
 */
export function errorHandler(
  err: Error,
  c: Context<{ Bindings: Env; Variables: { logger: Logger } }>
) {
  const logger = c.get('logger');

  // Check if this is a ZodError (validation error)
  if (
    err &&
    typeof err === 'object' &&
    'name' in err &&
    err.name === 'ZodError' &&
    'issues' in err
  ) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- ZodError typing requires dynamic access
    const zodError = err as any;
    logger.warn('Validation error', {
      path: c.req.path,
      method: c.req.method,
      issues: zodError.issues,
    });

    return c.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Zod issue structure is dynamic
          details: (zodError.issues || []).map((issue: any) => ({
            path: issue.path,
            message: issue.message,
            code: issue.code,
          })),
        },
      },
      400
    );
  }

  // For all other errors, convert to ApiError
  const apiError = toApiError(err);

  // Log the error with appropriate level
  if (apiError.statusCode >= 500) {
    // Server errors - log with full details
    const label = apiError.statusCode === 503 ? 'Service unavailable' : 'Internal server error';
    logger.error(label, err, {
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

  // Return error response wrapped in success: false
  return c.json(
    {
      success: false,
      error: apiError.toJSON(),
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    apiError.statusCode as any
  );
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
