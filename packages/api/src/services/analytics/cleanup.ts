/**
 * Analytics Cleanup Service
 *
 * Functions for cleaning up old analytics data after monthly rollup
 */

import { ANALYTICS_RETENTION_DAYS_DEFAULT } from '@pixflare/config';
import { logger } from '@/lib/logger';

/**
 * Delete analytics_daily rows older than the retention period
 * Only deletes data that has been rolled up to monthly aggregates
 *
 * @param rawDb - D1 database binding
 * @param retentionDays - Number of days to retain daily data (default: 90)
 * @returns Number of rows deleted
 */
export async function cleanupOldAnalyticsDaily(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rawDb: any,
  retentionDays: number = ANALYTICS_RETENTION_DAYS_DEFAULT
): Promise<number> {
  // Validate retention period
  if (retentionDays < 0) {
    throw new Error(`Invalid retention period: ${retentionDays} days (must be >= 0)`);
  }

  // Calculate cutoff date (YYYY-MM-DD format)
  // Subtract retention days in milliseconds for accurate calculation
  const now = Date.now();
  const cutoffMs = now - retentionDays * 24 * 60 * 60 * 1000;
  const cutoffDate = new Date(cutoffMs);
  const cutoffDateStr = cutoffDate.toISOString().split('T')[0];

  logger.info('Cleaning up old analytics_daily data', {
    retentionDays,
    cutoffDate: cutoffDateStr,
  });

  try {
    // Only delete days already rolled up to analytics_monthly, and their rollups with them
    const [dailyResult, ...rollupResults] = await rawDb.batch(
      ['analytics_daily', 'analytics_daily_dimensions', 'analytics_daily_images'].map((table) =>
        rawDb
          .prepare(
            `DELETE FROM ${table}
             WHERE date < ?
             AND SUBSTR(date, 1, 7) IN (
               SELECT year_month FROM analytics_monthly
             )`
          )
          .bind(cutoffDateStr)
      )
    );

    const deletedCount = dailyResult?.meta?.changes || 0;

    logger.info('Analytics cleanup completed', {
      deletedRows: deletedCount,
      deletedRollupRows: rollupResults.reduce(
        (sum: number, result: { meta?: { changes?: number } }) => sum + (result.meta?.changes || 0),
        0
      ),
      cutoffDate: cutoffDateStr,
    });

    return deletedCount;
  } catch (error) {
    logger.error('Failed to cleanup analytics_daily', error, {
      cutoffDate: cutoffDateStr,
    });
    throw error;
  }
}
