/**
 * Scheduled Analytics Aggregation Job
 *
 * Runs daily at 2 AM UTC to aggregate Analytics Engine data to D1.
 * This provides long-term storage (90+ days) and efficient querying for dashboards.
 *
 * Cron schedule: "0 2 * * *" (every day at 2 AM UTC)
 */

import type { Env } from '@pixflare/shared/types';
import { getDateDaysAgo, isAnalyticsEnabled } from '@/lib/analytics';
import { getDb } from '@/lib/db';
import { logger } from '@/lib/logger';
import {
  aggregateDailyToD1,
  rollupDailyDimensions,
  snapshotStorageToD1,
} from '@/services/analytics';

/* Roll finished days into the dashboard breakdowns, never failing the job as reads fall back */
async function rollupDimensions(env: Env, throughDate: string): Promise<void> {
  if (!isAnalyticsEnabled(env)) return;
  try {
    await rollupDailyDimensions(env.DB, throughDate);
  } catch (error) {
    logger.error('Analytics dimension rollup failed (non-fatal)', error, { through: throughDate });
  }
}

/**
 * Scheduled handler for daily analytics aggregation
 */
export async function handleScheduledAggregation(env: Env): Promise<{
  date: string;
  rowsAggregated: number;
  rowsInserted: number;
  monthlyRollupRows?: number;
  cleanupDeletedRows?: number;
}> {
  logger.info('Starting daily analytics aggregation job');

  const drizzleDb = getDb(env.DB);

  // Aggregate yesterday's data (use previous day since we run at 2 AM)
  const yesterday = getDateDaysAgo(1);

  try {
    // Snapshot storage regardless of Analytics Engine availability, so run first
    try {
      const snapshotted = await snapshotStorageToD1(env.DB, yesterday);
      logger.info('Storage snapshot completed', { date: yesterday, snapshotted });
    } catch (snapshotError) {
      logger.error('Storage snapshot failed (non-fatal)', snapshotError, { date: yesterday });
    }

    // Run daily aggregation and monthly rollup (if needed)
    let result: Awaited<ReturnType<typeof aggregateDailyToD1>>;
    try {
      result = await aggregateDailyToD1(env, drizzleDb, env.DB, yesterday);
    } finally {
      // Runs even if aggregation fails, so the dashboard stays quick to load either way
      await rollupDimensions(env, yesterday);
    }
    logger.info('Successfully aggregated analytics data', {
      date: yesterday,
      rowsAggregated: result.rowsAggregated,
      rowsInserted: result.rowsInserted,
      monthlyRollupRows: result.monthlyRollupRows,
    });

    // Clean up old daily data after successful aggregation
    let cleanupDeletedRows: number | undefined;
    try {
      const { cleanupOldAnalyticsDaily } = await import('@/services/analytics/cleanup');
      const retentionDays = env.ANALYTICS_RETENTION_DAYS
        ? parseInt(env.ANALYTICS_RETENTION_DAYS, 10)
        : 90;

      // Validate parsed retention days
      if (isNaN(retentionDays) || retentionDays < 0) {
        logger.warn('Invalid ANALYTICS_RETENTION_DAYS, using default', {
          configuredValue: env.ANALYTICS_RETENTION_DAYS,
          usingDefault: 90,
        });
        cleanupDeletedRows = await cleanupOldAnalyticsDaily(env.DB, 90);
      } else {
        cleanupDeletedRows = await cleanupOldAnalyticsDaily(env.DB, retentionDays);
      }

      logger.info('Analytics cleanup completed', { deletedRows: cleanupDeletedRows });
    } catch (cleanupError) {
      // Cleanup failure is non-fatal
      logger.error('Analytics cleanup failed (non-fatal)', cleanupError);
    }

    return {
      date: yesterday,
      rowsAggregated: result.rowsAggregated,
      rowsInserted: result.rowsInserted,
      ...(result.monthlyRollupRows !== undefined && {
        monthlyRollupRows: result.monthlyRollupRows,
      }),
      ...(cleanupDeletedRows !== undefined && { cleanupDeletedRows }),
    };
  } catch (error) {
    logger.error('Failed to aggregate analytics data', error, { date: yesterday });
    throw error;
  }
}
