/**
 * PixelFlare CDN - API Worker Entry Point
 *
 * Main Cloudflare Worker handling both:
 * - Public CDN routes (/{owner}/{album}/{filename}/{variant?})
 * - Private API routes (/v1/*)
 */

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import type { ExportedHandlerScheduledHandler } from '@cloudflare/workers-types';
import type { Env } from '@pixflare/shared/types';
import { cdnRouter } from './routes/cdn';
import { apiRouter } from './routes/api';

const app = new Hono<{ Bindings: Env }>();

// Global middleware
app.use('*', logger());

// CORS for API endpoints only
app.use('/v1/*', cors({
  origin: (origin, c) => {
    const appHost = c.env.APP_HOST;
    if (origin.includes(appHost)) {
      return origin;
    }
    return null;
  },
  credentials: true,
}));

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

// Error handler
app.onError((err, c) => {
  console.error('Unhandled error:', err);
  return c.json({
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
  }, 500);
});

// Scheduled handler for cron jobs
const scheduled: ExportedHandlerScheduledHandler<Env> = async (_event, env, _ctx) => {
  console.log('Running scheduled cleanup job...');

  try {
    const { getDb } = await import('./lib/db');
    const { cleanupOldDeletedImages } = await import('./services/images');

    const db = getDb(env.DB);
    const r2Bucket = env.R2_BUCKET;

    // Delete images older than 24 hours (24 * 60 * 60 * 1000 ms)
    const MAX_AGE_MS = 24 * 60 * 60 * 1000;

    const deletedCount = await cleanupOldDeletedImages(db, r2Bucket, MAX_AGE_MS);

    console.log(`Cleanup complete: Permanently deleted ${deletedCount} images`);
  } catch (error) {
    console.error('Scheduled cleanup job failed:', error);
  }
};

// Export both the fetch handler and scheduled handler
export default {
  fetch: app.fetch,
  scheduled,
};
