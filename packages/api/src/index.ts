/**
 * PixelFlare CDN - API Worker Entry Point
 *
 * Main Cloudflare Worker handling both:
 * - Public CDN routes (/{owner}/{album}/{filename}/{variant?})
 * - Private API routes (/v1/*)
 */

import type { ExportedHandlerScheduledHandler } from '@cloudflare/workers-types';
import { OpenAPIHono } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import type { Env, VariantQueueMessage } from '@pixflare/shared/types';
import { createLogger, type Logger } from '@/lib/logger';
import { loggingMiddleware } from '@/middleware/logging';
import { securityHeadersAPI, securityHeadersCDN } from '@/middleware/security';
import { apiRouter } from '@/routes/api';
import { cdnRouter } from '@/routes/cdn';
import { handleVariantQueue } from '@/queue/variant-consumer';

const app = new OpenAPIHono<{ Bindings: Env; Variables: { logger: Logger } }>();

// Global middleware - structured logging
app.use('*', loggingMiddleware);

// Security headers for API routes
app.use('/v1/*', securityHeadersAPI);

// Security headers for CDN routes (with caching)
// Only apply to routes that are NOT /v1/* or /health
app.use('*', async (c, next) => {
  const path = c.req.path;
  if (!path.startsWith('/v1') && path !== '/health') {
    return securityHeadersCDN(c, next);
  }
  await next();
});

// CORS for API endpoints only
app.use(
  '/v1/*',
  cors({
    origin: (origin, c) => {
      const appHost = c.env.APP_HOST;
      if (origin.includes(appHost)) {
        return origin;
      }
      return null;
    },
    credentials: true,
  })
);

// Mount routers
app.route('/v1', apiRouter); // Private API routes (must be mounted first)
app.route('/', cdnRouter); // Public CDN routes (catch-all, must be last)

// Health check endpoint (public, for monitoring)
app.get('/health', (c) => {
  return c.json({ status: 'ok', time: new Date().toISOString() });
});

// 404 handler
app.notFound((c) => {
  return c.json({ code: 'NOT_FOUND', message: 'Resource not found' }, 404);
});

// Error handler - centralized error handling with proper formatting
app.onError(async (err, c) => {
  const { errorHandler } = await import('@/middleware/error-handler');
  return errorHandler(err, c);
});

// Scheduled handler for cron jobs
const scheduled: ExportedHandlerScheduledHandler<Env> = async (_event, env, _ctx) => {
  const logger = createLogger({ job: 'cleanup', type: 'scheduled' });
  logger.info('Starting scheduled cleanup job');

  try {
    const { getDb } = await import('@/lib/db');
    const { cleanupOldDeletedImages } = await import('@/services/images');
    const { SOFT_DELETE_RETENTION_MS } = await import('@pixflare/config');

    const db = getDb(env.DB);
    const r2Bucket = env.R2_BUCKET;

    const deletedCount = await cleanupOldDeletedImages(db, r2Bucket, SOFT_DELETE_RETENTION_MS);

    logger.info('Cleanup job completed successfully', {
      deletedCount,
      maxAgeMs: SOFT_DELETE_RETENTION_MS,
    });
  } catch (error) {
    logger.error('Scheduled cleanup job failed', error);
  }
};

// Queue handler for variant generation
const queue = async (batch: MessageBatch<VariantQueueMessage>, env: Env): Promise<void> => {
  await handleVariantQueue(batch, env);
};

// Export fetch, scheduled, and queue handlers
export default {
  fetch: app.fetch,
  scheduled,
  queue,
};
