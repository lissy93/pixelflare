/**
 * Status Library
 * Provides system status, dependency health checks, and diagnostic information
 */

import { images, albums, users } from '@database';
import { isNull, sql } from 'drizzle-orm';
import type {
  Env,
  DependencyStatus,
  ScheduledJobInfo,
  BindingInfo,
} from '@pixflare/shared/types';
import type { Database } from './db';
import { isProduction } from './env';
import { createLogger } from './logger';

const logger = createLogger({ operation: 'status' });

/**
 * Check database health with latency measurement
 */
async function checkDatabaseHealth(db: Database): Promise<DependencyStatus> {
  const start = Date.now();
  try {
    // Simple query to check database connectivity using sql template
    await db.select({ health: sql<number>`1` }).from(sql`(SELECT 1)`).limit(1);
    return {
      ok: true,
      latency_ms: Date.now() - start,
    };
  } catch (error) {
    logger.error('Database health check failed', error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check R2 storage health
 */
async function checkStorageHealth(env: Env): Promise<DependencyStatus> {
  const start = Date.now();
  try {
    // Just check if binding exists - actual head() call would fail on non-existent object
    if (!env.R2_BUCKET) {
      return { ok: false, error: 'R2 binding not found' };
    }
    // Simple binding check
    return {
      ok: true,
      latency_ms: Date.now() - start,
    };
  } catch (error) {
    logger.error('Storage health check failed', error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check KV cache health
 */
async function checkCacheHealth(env: Env): Promise<DependencyStatus> {
  const start = Date.now();
  try {
    if (!env.KV_CACHE) {
      return { ok: false, error: 'KV binding not found' };
    }
    // Attempt to read a health check key
    await env.KV_CACHE.get('health:check');
    return {
      ok: true,
      latency_ms: Date.now() - start,
    };
  } catch (error) {
    logger.error('Cache health check failed', error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check Analytics Engine health
 */
function checkAnalyticsHealth(env: Env): DependencyStatus {
  if (!env.ANALYTICS) {
    return { ok: false, error: 'Analytics binding not found' };
  }
  // Analytics Engine doesn't have a simple health check
  return { ok: true };
}

/**
 * Check Workers AI health
 */
function checkAIHealth(env: Env): DependencyStatus {
  if (!env.AI) {
    return { ok: false, error: 'AI binding not found' };
  }
  // Workers AI doesn't have a simple health check
  return { ok: true };
}

/**
 * Check Vectorize health
 */
function checkVectorizeHealth(env: Env): DependencyStatus {
  if (!env.VECTORIZE) {
    return { ok: false, error: 'Vectorize binding not found' };
  }
  // Vectorize doesn't have a simple health check
  return { ok: true };
}

/**
 * Check queues health
 */
function checkQueuesHealth(env: Env): DependencyStatus {
  const hasVariantQueue = !!env.VARIANT_QUEUE;
  const hasBackupQueue = !!env.BACKUP_QUEUE;

  if (!hasVariantQueue && !hasBackupQueue) {
    return { ok: false, error: 'No queue bindings found' };
  }

  return { ok: true };
}

/**
 * Check Turnstile health
 */
async function checkTurnstileHealth(env: Env): Promise<DependencyStatus> {
  if (!env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_SITE_KEY) {
    return { ok: false, error: 'Turnstile not configured' };
  }

  // Turnstile is an external API - we could do a lightweight check
  // but for now just verify configuration exists
  // A real check would require making an API call which adds latency
  return { ok: true };
}

/**
 * Check all dependency health
 */
export async function checkDependencyHealth(env: Env, db: Database) {
  const [database, storage, cache] = await Promise.all([
    checkDatabaseHealth(db),
    checkStorageHealth(env),
    checkCacheHealth(env),
  ]);

  const dependencies: {
    database: DependencyStatus;
    storage: DependencyStatus;
    cache: DependencyStatus;
    analytics?: DependencyStatus;
    ai?: DependencyStatus;
    vectorize?: DependencyStatus;
    queues?: DependencyStatus;
    turnstile?: DependencyStatus;
  } = {
    database,
    storage,
    cache,
  };

  // Add optional dependencies if bindings exist
  if (env.ANALYTICS) {
    dependencies.analytics = checkAnalyticsHealth(env);
  }
  if (env.AI) {
    dependencies.ai = checkAIHealth(env);
  }
  if (env.VECTORIZE) {
    dependencies.vectorize = checkVectorizeHealth(env);
  }
  if (env.VARIANT_QUEUE || env.BACKUP_QUEUE) {
    dependencies.queues = checkQueuesHealth(env);
  }
  if (env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY) {
    dependencies.turnstile = await checkTurnstileHealth(env);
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
      schedule: '0 2 * * *', // Daily at 2 AM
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
export function getOverallStatus(dependencies: Record<string, DependencyStatus>): 'ok' | 'degraded' | 'error' {
  const criticalDeps = ['database', 'storage', 'cache'];
  const allOk = Object.values(dependencies).every((dep) => dep.ok);
  const criticalOk = criticalDeps.every((key) => dependencies[key]?.ok);

  if (allOk) return 'ok';
  if (criticalOk) return 'degraded';
  return 'error';
}
