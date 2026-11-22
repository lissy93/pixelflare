/**
 * Status Library
 * Provides system status, dependency health checks, and diagnostic information
 */

import { images, albums, users } from '@database';
import { isNull, sql } from 'drizzle-orm';
import { ANALYTICS_CRON_DEFAULT, CORE_SERVICES, QUEUE_BINDINGS } from '@pixflare/config';
import type { Env, DependencyStatus, ScheduledJobInfo, BindingInfo } from '@pixflare/shared/types';
import type { Database } from './db';
import { isProduction } from './env';
import { createLogger } from './logger';

const logger = createLogger({ operation: 'status' });

/**
 * Generic health check wrapper with error handling and latency measurement
 */
async function withHealthCheck<T = void>(
  name: string,
  check: () => Promise<T>,
  getMetadata?: (result: T) => Record<string, unknown>
): Promise<DependencyStatus> {
  const start = Date.now();
  try {
    const result = await check();
    return {
      ok: true,
      latency_ms: Date.now() - start,
      ...(getMetadata && { metadata: getMetadata(result) }),
    };
  } catch (error) {
    logger.error(`${name} health check failed`, error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Synchronous health check wrapper for instant checks
 */
function withSyncHealthCheck(
  name: string,
  check: () => void,
  metadata?: Record<string, unknown>
): DependencyStatus {
  const start = Date.now();
  try {
    check();
    return {
      ok: true,
      latency_ms: Date.now() - start,
      ...(metadata && { metadata }),
    };
  } catch (error) {
    logger.error(`${name} health check failed`, error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check database health with latency measurement
 */
async function checkDatabaseHealth(db: Database, env: Env): Promise<DependencyStatus> {
  return withHealthCheck(
    'Database',
    async () => {
      await db
        .select({ health: sql<number>`1` })
        .from(sql`(SELECT 1)`)
        .limit(1);
    },
    () => ({ database_name: env.D1_DB_NAME || 'unknown' })
  );
}

/**
 * Check R2 storage health
 */
function checkStorageHealth(env: Env): DependencyStatus {
  if (!env.R2_BUCKET) {
    return { ok: false, error: 'R2 binding not found' };
  }
  return withSyncHealthCheck(
    'Storage',
    () => {
      // Verify binding exists
      if (!env.R2_BUCKET) throw new Error('R2 binding not found');
    },
    { bucket_name: env.R2_BUCKET_NAME || 'unknown' }
  );
}

/**
 * Check KV cache health
 */
async function checkCacheHealth(env: Env): Promise<DependencyStatus> {
  if (!env.KV_CACHE) {
    return { ok: false, error: 'KV binding not found' };
  }
  return withHealthCheck('Cache', async () => {
    // Attempt to read a health check key (will return null but proves connection)
    await env.KV_CACHE.get('health:check');
  });
}

/**
 * Check Analytics Engine health
 */
function checkAnalyticsHealth(env: Env): DependencyStatus {
  if (!env.ANALYTICS) {
    return { ok: false, error: 'Analytics binding not found' };
  }
  // Don't write actual data to avoid pollution - just check binding exists
  return withSyncHealthCheck('Analytics', () => {
    if (!env.ANALYTICS) throw new Error('Analytics binding not found');
  });
}

/**
 * Check Workers AI health
 */
function checkAIHealth(env: Env): DependencyStatus {
  if (!env.AI) {
    return { ok: false, error: 'AI binding not found' };
  }
  // Binding check only - actual inference would add significant latency
  return withSyncHealthCheck('AI', () => {
    if (!env.AI) throw new Error('AI binding not found');
  });
}

/**
 * Check Vectorize health
 */
async function checkVectorizeHealth(env: Env): Promise<DependencyStatus> {
  if (!env.VECTORIZE) {
    return { ok: false, error: 'Vectorize binding not found' };
  }
  const vectorize = env.VECTORIZE;
  return withHealthCheck('Vectorize', async () => {
    // Lightweight query - will succeed even if index is empty
    await vectorize.query([0.0], { topK: 1 });
  });
}

/**
 * Check queues health
 */
function checkQueuesHealth(env: Env): DependencyStatus {
  const enabledQueues = QUEUE_BINDINGS.filter((queue) => !!env[queue.key]).map(
    (queue) => queue.label
  );

  if (enabledQueues.length === 0) {
    return { ok: false, error: 'No queue bindings found' };
  }

  return withSyncHealthCheck(
    'Queues',
    () => {
      if (enabledQueues.length === 0) {
        throw new Error('No queue bindings found');
      }
    },
    { queues: enabledQueues }
  );
}

/**
 * Check Turnstile health
 */
function checkTurnstileHealth(env: Env): DependencyStatus {
  if (!env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_SITE_KEY) {
    return { ok: false, error: 'Turnstile not configured' };
  }
  // Config check only - external API call would add latency
  return withSyncHealthCheck('Turnstile', () => {
    if (!env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_SITE_KEY) {
      throw new Error('Turnstile not configured');
    }
  });
}

/**
 * Check Cloudflare Pages health
 */
function checkPagesHealth(env: Env): DependencyStatus {
  if (!env.APP_HOST) {
    return { ok: false, error: 'Pages not configured' };
  }
  return withSyncHealthCheck(
    'Pages',
    () => {
      if (!env.APP_HOST) throw new Error('Pages not configured');
    },
    { host: env.APP_HOST }
  );
}

/**
 * Check all dependency health
 */
export async function checkDependencyHealth(env: Env, db: Database) {
  // Run core async checks in parallel
  const [database, cache] = await Promise.all([
    checkDatabaseHealth(db, env),
    checkCacheHealth(env),
  ]);

  // Sync checks can run immediately
  const storage = checkStorageHealth(env);

  const dependencies: {
    database: DependencyStatus;
    storage: DependencyStatus;
    cache: DependencyStatus;
    analytics?: DependencyStatus;
    ai?: DependencyStatus;
    vectorize?: DependencyStatus;
    queues?: DependencyStatus;
    turnstile?: DependencyStatus;
    pages?: DependencyStatus;
  } = {
    database,
    storage,
    cache,
  };

  // Add optional dependencies
  // Sync checks
  if (env.ANALYTICS) {
    dependencies.analytics = checkAnalyticsHealth(env);
  }
  if (env.AI) {
    dependencies.ai = checkAIHealth(env);
  }
  if (QUEUE_BINDINGS.some((queue) => !!env[queue.key])) {
    dependencies.queues = checkQueuesHealth(env);
  }
  if (env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY) {
    dependencies.turnstile = checkTurnstileHealth(env);
  }
  if (env.APP_HOST) {
    dependencies.pages = checkPagesHealth(env);
  }

  // Async checks
  if (env.VECTORIZE) {
    dependencies.vectorize = await checkVectorizeHealth(env);
  }

  return dependencies;
}

/**
 * Get feature flags from environment
 */
export function getFeatureFlags(env: Env) {
  return {
    ai_classification: env.ENABLE_AI_CLASSIFICATION === 'true',
    nsfw_detection: env.ENABLE_AI_NSFW_DETECTION === 'true',
    vectorize_search: !!env.VECTORIZE,
    realtime_analytics: env.ANALYTICS_REALTIME_ENABLED === 'true',
    batch_analytics: env.ANALYTICS_BATCH_ENABLED === 'true',
    audit_logs: env.AUDIT_LOG_ENABLED !== 'false', // Enabled by default (opt-out)
    usage_limits: env.USAGE_LIMITS_ENABLED === 'true',
    backup: !!env.BACKUP_QUEUE,
    cloudflare_access: !!env.CF_ACCESS_AUD && env.MOCK_AUTH_ENABLED !== 'true',
    turnstile_captcha: !!env.TURNSTILE_SECRET_KEY && !!env.TURNSTILE_SITE_KEY,
  };
}

/**
 * Get latest migration version from database
 */
export async function getLatestMigration(d1: D1Database): Promise<string> {
  try {
    const result = await d1
      .prepare('SELECT name FROM d1_migrations ORDER BY id DESC LIMIT 1')
      .first<{ name: string }>();
    return result?.name || 'unknown';
  } catch (error) {
    logger.error('Failed to get migration version', error);
    return 'unknown';
  }
}

/**
 * Get resource counts from database
 */
export async function getResourceCounts(db: Database) {
  try {
    const [imageCount, albumCount, userCount] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)` })
        .from(images)
        .where(isNull(images.deleted_at)),
      db.select({ count: sql<number>`count(*)` }).from(albums),
      db.select({ count: sql<number>`count(*)` }).from(users),
    ]);

    return {
      images: Number(imageCount[0]?.count || 0),
      albums: Number(albumCount[0]?.count || 0),
      users: Number(userCount[0]?.count || 0),
    };
  } catch (error) {
    logger.error('Failed to get resource counts', error);
    return {
      images: 0,
      albums: 0,
      users: 0,
    };
  }
}

/**
 * Get scheduled jobs information
 */
export function getScheduledJobsInfo(env: Env): ScheduledJobInfo[] {
  const jobs: ScheduledJobInfo[] = [];

  // Cleanup job (always enabled if app is running)
  jobs.push({
    name: 'cleanup',
    enabled: true,
    schedule: '0 1 * * *', // Daily at 1 AM
    description: 'Soft delete cleanup and retention enforcement',
  });

  // Analytics aggregation (enabled if analytics is configured)
  if (env.ANALYTICS_BATCH_ENABLED === 'true') {
    jobs.push({
      name: 'analytics_aggregation',
      enabled: true,
      schedule: env.ANALYTICS_AGGREGATION_CRON || ANALYTICS_CRON_DEFAULT,
      description: 'Analytics data aggregation and rollup',
    });
  }

  // Backup sync (enabled if backup queue exists)
  if (env.BACKUP_QUEUE) {
    jobs.push({
      name: 'backup_sync',
      enabled: true,
      schedule: '0 */6 * * *', // Every 6 hours
      description: 'S3 backup synchronization',
    });
  }

  return jobs;
}

/**
 * Get binding information (sanitized based on environment)
 */
export function getBindingInfo(env: Env): BindingInfo {
  const isProd = isProduction(env);
  const info: BindingInfo = {};

  // In production, show names but not IDs
  // In development, show everything
  if (env.D1_DB_NAME) {
    info.database = env.D1_DB_NAME;
  }
  if (env.R2_BUCKET_NAME) {
    info.storage_bucket = env.R2_BUCKET_NAME;
  }
  if (env.KV_CACHE_ID && !isProd) {
    info.cache_namespace = env.KV_CACHE_ID;
  }
  if (env.QUEUE_VARIANT_NAME) {
    info.variant_queue = env.QUEUE_VARIANT_NAME;
  }

  // Note: ANALYTICS, VECTORIZE, and BACKUP_QUEUE are binding objects, not names
  // We can only report if they exist, not their configured names

  return info;
}

/**
 * Determine overall system status based on dependencies
 */
export function getOverallStatus(
  dependencies: Record<string, DependencyStatus>
): 'ok' | 'degraded' | 'error' {
  const allOk = Object.values(dependencies).every((dep) => dep.ok);
  // eslint-disable-next-line security/detect-object-injection
  const criticalOk = CORE_SERVICES.every((key) => dependencies[key]?.ok);

  if (allOk) return 'ok';
  if (criticalOk) return 'degraded';
  return 'error';
}
