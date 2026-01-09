/**
 * Pixelflare CDN - Logging Middleware
 *
 * Adds request context to logs and tracks request/response lifecycle
 */

import { createMiddleware } from 'hono/factory';
import { SLOW_REQUEST_THRESHOLD_MS, X_REQUEST_ID } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from './auth';
import { createLogger, type Logger } from '@/lib/logger';

/**
 * Middleware to add request context to logger
 */
export const loggingMiddleware = createMiddleware<{
  Bindings: Env;
  Variables: { logger: Logger; auth?: AuthContext };
}>(async (c, next) => {
  // Generate or extract request ID
  const requestId = c.req.header(X_REQUEST_ID) || crypto.randomUUID();

  // Create logger with request context and environment
  const logger = createLogger(
    {
      requestId,
      path: c.req.path,
      method: c.req.method,
    },
    c.env.ENVIRONMENT
  );

  // Set logger in context
  c.set('logger', logger);

  // Add request ID to response headers
  c.header(X_REQUEST_ID, requestId);

  // Log incoming request
  logger.debug('Incoming request', {
    userAgent: c.req.header('User-Agent'),
    ip: c.req.header('CF-Connecting-IP'),
  });

  const start = Date.now();

  try {
    await next();

    // Log completed request
    const duration = Date.now() - start;
    const statusCode = c.res.status;

    logger.debug('Request completed', {
      statusCode,
      duration,
    });

    // Warn on slow requests
    if (duration > SLOW_REQUEST_THRESHOLD_MS) {
      logger.warn('Slow request detected', {
        statusCode,
        duration,
      });
    }
  } catch (error) {
    const duration = Date.now() - start;
    logger.error('Request failed', error, { duration });
    throw error;
  }
});

/**
 * Get logger from context with optional additional context
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getLogger(c: any): Logger {
  return c.get('logger') as Logger;
}
