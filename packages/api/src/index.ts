/**
 * Pixelflare CDN - API Worker Entry Point
 *
 * Main Cloudflare Worker handling both:
 * - Public CDN routes (/{owner}/{album}/{filename}/{variant?})
 * - Private API routes (/v1/*)
 */

import type { ExportedHandlerScheduledHandler } from '@cloudflare/workers-types';
import { initAuthConfig, authHandler } from '@hono/auth-js';
import { OpenAPIHono } from '@hono/zod-openapi';
import { MCP_PATH } from '@pixflare/config';
import type {
  Env,
  VariantQueueMessage,
  BackupQueueMessage,
  CustomDomainQueueMessage,
  WebhookQueueMessage,
} from '@pixflare/shared/types';
import { createLogger, setGlobalEnvironment, type Logger } from '@/lib/logger';
import { corsPublicAPI, corsAuthenticatedAPI, corsAuthJS, corsAuthCheck } from '@/middleware/cors';
import { customDomainMiddleware } from '@/middleware/custom-domain';
import { loggingMiddleware } from '@/middleware/logging';
import { securityHeadersAPI, securityHeadersCDN } from '@/middleware/security';
import { handleBackupQueue } from '@/queue/backup-consumer';
import { handleCustomDomainQueue } from '@/queue/custom-domain-consumer';
import { handleVariantQueue } from '@/queue/variant-consumer';
import { handleWebhookQueue } from '@/queue/webhook-consumer';
import { apiRouter } from '@/routes/api';
import { cdnRouter } from '@/routes/cdn';
import { createMcpRouter } from '@/routes/mcp';
import { rootRouter } from '@/routes/root';
import { createAuthConfig } from './lib/authjs';

const app = new OpenAPIHono<{ Bindings: Env; Variables: { logger: Logger } }>();

// Global middleware - structured logging
app.use('*', loggingMiddleware);

// Custom domain handler - must be before routers
app.use('*', customDomainMiddleware);

// Security headers for API routes
app.use('/v1/*', securityHeadersAPI);

// Security headers for Auth.js routes
app.use('/auth/*', securityHeadersAPI);

// Security headers for CDN routes (with caching)
// Only apply to routes that are NOT /v1/*, /auth/*, or /health
app.use('*', async (c, next) => {
  const path = c.req.path;
  if (!path.startsWith('/v1') && !path.startsWith('/auth') && path !== '/health') {
    return securityHeadersCDN(c, next);
  }
  await next();
});

// CORS for public API endpoints
app.use('/v1/public/*', corsPublicAPI);

// CORS for authenticated API endpoints
app.use('/v1/*', corsAuthenticatedAPI);

// CORS for auth check endpoint
app.use('/_auth-check', corsAuthCheck);

// CORS for Auth.js routes
app.use('/auth/*', corsAuthJS);

// Initialize Auth.js config only if AUTH_MODE is 'authjs'
app.use('*', async (c, next) => {
  if (c.env.AUTH_MODE === 'authjs') {
    return initAuthConfig(() => createAuthConfig(c.env))(c, next);
  }
  await next();
});

// Health check endpoint (public, for monitoring)
app.get('/health', (c) => {
  return c.json({ status: 'ok', time: new Date().toISOString() });
});

// Auth check endpoint - verifies if request is authenticated
// Returns 204 if authenticated, 401 if not
app.get('/_auth-check', async (c) => {
  const authMode = c.env.AUTH_MODE || 'cloudflare';

  // No-auth mode: always authenticated (development only)
  if (authMode === 'none') {
    return c.body(null, 204);
  }

  // Mock auth mode (when MOCK_AUTH_ENABLED=true)
  if (c.env.MOCK_AUTH_ENABLED === 'true') {
    const mockAuthHeader = c.req.header('X-Mock-Auth');
    if (mockAuthHeader) {
      try {
        const mockAuth = JSON.parse(mockAuthHeader) as { owner: string };
        if (mockAuth.owner) {
          return c.body(null, 204);
        }
      } catch {
        // Invalid mock auth header, fall through
      }
    }
    // Mock auth enabled but no valid header - return 401
    return c.json({ code: 'UNAUTHORIZED', message: 'Not authenticated' }, 401);
  }

  // Auth.js mode: verify session JWT
  if (authMode === 'authjs') {
    try {
      const cookieHeader = c.req.header('Cookie');
      if (!cookieHeader) {
        return c.json({ code: 'UNAUTHORIZED', message: 'Not authenticated' }, 401);
      }

      // Auth.js sets session token in cookie
      const sessionMatch = cookieHeader.match(/(?:__Secure-)?authjs\.session-token=([^;]+)/);
      if (!sessionMatch) {
        return c.json({ code: 'UNAUTHORIZED', message: 'Not authenticated' }, 401);
      }

      const sessionToken = sessionMatch[1];

      // Verify JWT using Auth.js decode function
      if (!c.env.AUTH_SECRET) {
        const logger = c.get('logger');
        logger.error('AUTH_SECRET not configured');
        return c.json({ code: 'UNAUTHORIZED', message: 'Authentication not configured' }, 401);
      }

      // Import decode function from @auth/core/jwt
      const { decode } = await import('@auth/core/jwt');

      // Auth.js uses the cookie name as salt for JWT encryption
      const cookieName =
        c.env.ENVIRONMENT === 'production'
          ? '__Secure-authjs.session-token'
          : 'authjs.session-token';

      const payload = await decode({
        token: sessionToken,
        secret: c.env.AUTH_SECRET,
        salt: cookieName,
      });

      if (!payload || !payload.email) {
        return c.json({ code: 'UNAUTHORIZED', message: 'Invalid session' }, 401);
      }

      // Session is valid
      return c.body(null, 204);
    } catch (error) {
      const logger = c.get('logger');
      logger.error('Auth.js session verification error', {
        error: error instanceof Error ? error.message : String(error),
      });
      return c.json({ code: 'UNAUTHORIZED', message: 'Invalid session' }, 401);
    }
  }

  // Cloudflare Access mode: check JWT in header or cookie
  // Development mode: if CF_ACCESS_AUD is 'dev', skip authentication
  if (c.env.CF_ACCESS_AUD === 'dev') {
    return c.body(null, 204);
  }

  let accessJwt = c.req.header('Cf-Access-Jwt-Assertion');

  // If not in header, check cookie (for CORS requests from frontend)
  if (!accessJwt) {
    const cookieHeader = c.req.header('Cookie');
    if (cookieHeader) {
      const match = cookieHeader.match(/CF_Authorization=([^;]+)/);
      if (match) {
        accessJwt = match[1];
      }
    }
  }

  if (!accessJwt) {
    return c.json({ code: 'UNAUTHORIZED', message: 'Not authenticated' }, 401);
  }

  // Basic validation - just check if the JWT exists and is not empty
  // Full JWT verification happens in the actual API routes
  if (accessJwt.length > 0) {
    return c.body(null, 204);
  }

  return c.json({ code: 'UNAUTHORIZED', message: 'Not authenticated' }, 401);
});

// Auth.js routes (signin, callback, signout, session, etc.)
// Only mount if AUTH_MODE is 'authjs'
app.on(['GET', 'POST'], '/auth/*', async (c, next) => {
  if (c.env.AUTH_MODE === 'authjs') {
    return authHandler()(c, next);
  }
  return c.json({ code: 'NOT_FOUND', message: 'Auth.js not configured' }, 404);
});

// MCP endpoint, before /v1 so apiRouter's middleware only runs on each tool call's inner request
app.route(
  `/v1${MCP_PATH}`,
  createMcpRouter((req, c) => app.request(req, undefined, c.env, c.executionCtx))
);

// Mount routers
app.route('/v1', apiRouter); // Private API routes
app.route('/', rootRouter); // Root API information endpoint
app.route('/', cdnRouter); // Public CDN routes (catch-all, must be last)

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
const scheduled: ExportedHandlerScheduledHandler<Env> = async (event, env, _ctx) => {
  // Set global environment for all loggers
  if (env.ENVIRONMENT) {
    setGlobalEnvironment(env.ENVIRONMENT);
  }
  const {
    getCronJobType,
    CLEANUP_CRON_DEFAULT,
    ANALYTICS_CRON_DEFAULT,
    BACKUP_SYNC_CRON_DEFAULT,
    parseSoftDeleteRetentionMs,
  } = await import('@pixflare/config');

  // Read cron configuration from environment
  const cronConfig = {
    cleanupCron: env.CLEANUP_CRON || CLEANUP_CRON_DEFAULT,
    analyticsCron: env.ANALYTICS_AGGREGATION_CRON || ANALYTICS_CRON_DEFAULT,
    backupCron: env.BACKUP_SYNC_CRON || BACKUP_SYNC_CRON_DEFAULT,
    cleanupEnabled: true, // Always enabled if configured
    analyticsEnabled: true, // Always enabled if configured
    backupEnabled: true, // Always enabled if configured
  };

  const jobType = getCronJobType(event.cron, cronConfig);

  if (!jobType) {
    const { logger } = await import('@/lib/logger');
    logger.warn('Unknown cron schedule', { cron: event.cron });
    return;
  }

  // Daily cleanup job
  if (jobType === 'cleanup') {
    const logger = createLogger({ job: 'cleanup', type: 'scheduled' });
    logger.info('Starting scheduled cleanup job', { cron: event.cron });

    try {
      const { getDb } = await import('@/lib/db');
      const { cleanupOldDeletedImages, cleanupOrphanedUploads, checkStorageConsistency } =
        await import('@/services/images');
      const { softDeleteExpiredImages } = await import('@/services/images/expiration');
      const { cleanupOldAuditLogs } = await import('@/services/audit-logs/cleanup');
      const { AUDIT_LOG, ORPHANED_UPLOAD_RETENTION_HOURS } = await import('@pixflare/config');

      const db = getDb(env.DB);
      const r2Bucket = env.R2_BUCKET;
      const retentionMs = parseSoftDeleteRetentionMs(env.SOFT_DELETE_RETENTION_DAYS);
      const orphanedRetentionMs = ORPHANED_UPLOAD_RETENTION_HOURS * 60 * 60 * 1000;

      // First, check for storage consistency issues (uploaded=1 but R2 file missing)
      // This marks inconsistent records as uploaded=0 for the orphan cleanup to handle
      const consistencyResult = await checkStorageConsistency(db, r2Bucket, 7); // Check last 7 days

      // Second, soft-delete expired images
      const expiredCount = await softDeleteExpiredImages(
        db,
        env.CDN_PUBLIC_HOST,
        env.CLOUDFLARE_ZONE_ID,
        env.CLOUDFLARE_API_TOKEN
      );

      // Third, permanently delete old soft-deleted images
      const deletedCount = await cleanupOldDeletedImages(db, r2Bucket, retentionMs, env);

      // Fourth, cleanup orphaned uploads (uploaded=0 for >24 hours)
      // This includes auto-healing: if file exists in R2, marks as uploaded instead of deleting
      const orphanedResult = await cleanupOrphanedUploads(db, r2Bucket, orphanedRetentionMs, env);

      // Cleanup old audit log entries
      let auditLogsDeleted = 0;
      const auditEnabled = env.AUDIT_LOG_ENABLED !== 'false';
      if (auditEnabled) {
        auditLogsDeleted = await cleanupOldAuditLogs(db, AUDIT_LOG.RETENTION_DAYS);
      }

      // Process KV fallback queue for variant generation
      const { handleVariantQueueRecovery } = await import('@/scheduled/variant-queue-recovery');
      const queueRecoveryResult = await handleVariantQueueRecovery(env);

      logger.info('Cleanup job completed successfully', {
        consistencyChecked: 'last 7 days',
        consistencyInconsistent: consistencyResult.inconsistentCount,
        consistencyHealed: consistencyResult.healedCount,
        expiredCount,
        deletedCount,
        orphanedDeleted: orphanedResult.deletedCount,
        orphanedHealed: orphanedResult.healedCount,
        auditLogsDeleted,
        queueRecoveryProcessed: queueRecoveryResult.processed,
        queueRecoverySucceeded: queueRecoveryResult.succeeded,
        queueRecoveryFailed: queueRecoveryResult.failed,
        maxAgeMs: retentionMs,
      });
    } catch (error) {
      logger.error('Scheduled cleanup job failed', error);
    }
  }

  // Analytics aggregation job
  if (jobType === 'analytics') {
    const logger = createLogger({ job: 'analytics-aggregation', type: 'scheduled' });
    logger.info('Starting scheduled analytics aggregation job', { cron: event.cron });

    try {
      const { handleScheduledAggregation } = await import('@/scheduled/aggregate-analytics');
      const result = await handleScheduledAggregation(env);
      logger.info('Analytics aggregation job completed successfully', result);
    } catch (error) {
      logger.error('Scheduled analytics aggregation job failed', error);
    }
  }

  // S3 backup sync job
  if (jobType === 'backup') {
    const logger = createLogger({ job: 'backup-sync', type: 'scheduled' });
    logger.info('Starting scheduled backup sync job', { cron: event.cron });

    try {
      const { handleScheduledBackupSync } = await import('@/scheduled/backup-sync');
      const result = await handleScheduledBackupSync(env);
      logger.info('Backup sync job completed successfully', result);
    } catch (error) {
      logger.error('Scheduled backup sync job failed', error);
    }
  }
};

// Queue handler for image processing (variants + AI classification + S3 backup)
const queue = async (
  batch: MessageBatch<
    VariantQueueMessage | BackupQueueMessage | CustomDomainQueueMessage | WebhookQueueMessage
  >,
  env: Env
): Promise<void> => {
  // Set global environment for all loggers
  if (env.ENVIRONMENT) {
    setGlobalEnvironment(env.ENVIRONMENT);
  }

  const queueLogger = createLogger({ queue: batch.queue });
  queueLogger.debug('Queue consumer invoked', {
    queue: batch.queue,
    messageCount: batch.messages.length,
  });

  // Route to appropriate handler based on queue name
  if (batch.queue.includes('image-processing-queue')) {
    await handleVariantQueue(batch as MessageBatch<VariantQueueMessage>, env);
  } else if (batch.queue.includes('backup-queue')) {
    await handleBackupQueue(batch as MessageBatch<BackupQueueMessage>, env);
  } else if (batch.queue.includes('custom-domain-queue')) {
    await handleCustomDomainQueue(batch as MessageBatch<CustomDomainQueueMessage>, env);
  } else if (batch.queue.includes('webhook-queue')) {
    await handleWebhookQueue(batch as MessageBatch<WebhookQueueMessage>, env);
  } else {
    const logger = createLogger({ queue: batch.queue });
    logger.warn('Unknown queue', { queue: batch.queue });
  }
};

// Export fetch, scheduled, and queue handlers
export default {
  fetch: (request: Request, env: Env, ctx: ExecutionContext) => {
    // Set global environment for all loggers
    if (env.ENVIRONMENT) {
      setGlobalEnvironment(env.ENVIRONMENT);
    }
    return app.fetch(request, env, ctx);
  },
  scheduled,
  queue,
};
