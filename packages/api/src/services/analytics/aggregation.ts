/**
 * Analytics Service - Daily Aggregation
 *
 * Functions for aggregating Analytics Engine data to D1
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- Analytics data is dynamically typed from GraphQL */

import type { Env } from '@pixflare/shared/types';
import { isAnalyticsEnabled } from '@/lib/analytics';
import { logger } from '@/lib/logger';

/**
 * Update analytics metadata table with aggregation status
 */
async function updateAggregationMetadata(
  rawDb: any,
  date: string,
  rowCount: number
): Promise<void> {
  await rawDb
    .prepare(
      `INSERT OR REPLACE INTO analytics_meta (key, value, updated_at)
       VALUES (?, ?, datetime('now'))`
    )
    .bind('last_aggregation_date', date)
    .run();

  await rawDb
    .prepare(
      `INSERT OR REPLACE INTO analytics_meta (key, value, updated_at)
       VALUES (?, ?, datetime('now'))`
    )
    .bind('last_aggregation_count', String(rowCount))
    .run();
}

/**
 * Aggregate previous month's daily data into monthly totals
 * Called on the 1st of each month to compress old data
 */
async function aggregateMonthlyData(rawDb: any, yearMonth: string): Promise<number> {
  // Validate yearMonth format (YYYY-MM)
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) {
    throw new Error(`Invalid yearMonth format: ${yearMonth} (expected YYYY-MM)`);
  }

  logger.info('Aggregating monthly data', { yearMonth });

  // Aggregate all daily data for the given month into monthly totals
  const result = await rawDb
    .prepare(
      `INSERT INTO analytics_monthly (owner, year_month, requests, bandwidth_bytes)
       SELECT
         owner,
         ? as year_month,
         SUM(requests) as requests,
         SUM(bandwidth_bytes) as bandwidth_bytes
       FROM analytics_daily
       WHERE date LIKE ? || '-%'
         AND image_id = ''
         AND variant = ''
         AND requested_format = ''
         AND country = ''
         AND referrer = ''
       GROUP BY owner
       ON CONFLICT (owner, year_month)
       DO UPDATE SET
         requests = excluded.requests,
         bandwidth_bytes = excluded.bandwidth_bytes`
    )
    .bind(yearMonth, yearMonth)
    .run();

  const rowsAffected = result?.meta?.changes || 0;
  logger.info('Monthly aggregation completed', { yearMonth, rowsAffected });
  return rowsAffected;
}

/**
 * Check if we should run monthly aggregation (on 1st of month)
 * Returns the year-month string for the previous month if we should aggregate
 */
function shouldRunMonthlyAggregation(date: string): string | null {
  const currentDate = new Date(date);
  const dayOfMonth = currentDate.getUTCDate();

  // Only run on the 1st of the month
  if (dayOfMonth !== 1) {
    return null;
  }

  // Calculate previous month
  const prevMonth = new Date(currentDate);
  prevMonth.setUTCMonth(prevMonth.getUTCMonth() - 1);

  const year = prevMonth.getUTCFullYear();
  const month = String(prevMonth.getUTCMonth() + 1).padStart(2, '0');

  return `${year}-${month}`;
}

/**
 * Aggregate Analytics Engine data to D1 for a specific date
 * This is called by the scheduled worker (cron job) to persist data
 *
 * Uses Cloudflare GraphQL API to query Analytics Engine and insert into D1
 */
export async function aggregateDailyToD1(
  env: Env,
  _drizzleDb: any,
  rawDb: any,
  date: string
): Promise<{ rowsAggregated: number; rowsInserted: number; monthlyRollupRows?: number }> {
  if (!isAnalyticsEnabled(env)) {
    logger.info('Analytics disabled, skipping aggregation');
    return { rowsAggregated: 0, rowsInserted: 0 };
  }

  const { queryAnalyticsEngine, hasAnalyticsCredentials } = await import('@/lib/analytics-graphql');

  // Check if we have the required credentials
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = env.CLOUDFLARE_API_TOKEN;

  if (!hasAnalyticsCredentials(accountId, apiToken)) {
    logger.warn(
      'Analytics aggregation skipped: CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN not configured. Set these secrets for batch aggregation.'
    );
    return { rowsAggregated: 0, rowsInserted: 0 };
  }

  try {
    // Calculate next day for the query range (exclusive end)
    const nextDate = new Date(date);
    nextDate.setUTCDate(nextDate.getUTCDate() + 1);
    const endDate = nextDate.toISOString().split('T')[0];

    logger.info('Aggregating Analytics Engine data', { date, endDate });

    // Query Analytics Engine via GraphQL
    const rows = await queryAnalyticsEngine(accountId!, apiToken!, date, endDate);

    logger.info('Retrieved rows from Analytics Engine', { rowCount: rows.length });

    if (rows.length === 0) {
      logger.info('No data to aggregate for this period', { date });
      await updateAggregationMetadata(rawDb, date, 0);
      return { rowsAggregated: 0, rowsInserted: 0 };
    }

    // Insert/update rows in D1 (with deduplication via UPSERT)
    let insertedCount = 0;
    const uniqueOwners = new Set<string>();

    for (const row of rows) {
      // Skip empty rows
      if (!row.owner || !row.imageId) {
        continue;
      }

      // Track unique owners for storage snapshots
      uniqueOwners.add(row.owner);

      // Insert per-image stats
      await rawDb
        .prepare(
          `INSERT INTO analytics_daily (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
           DO UPDATE SET
             requests = requests + excluded.requests,
             bandwidth_bytes = bandwidth_bytes + excluded.bandwidth_bytes`
        )
        .bind(
          row.owner,
          date,
          row.imageId,
          row.variant,
          row.requestedFormat,
          row.country,
          row.referrer,
          row.requests,
          row.bandwidthBytes
        )
        .run();

      insertedCount++;

      // Also update user totals (empty strings for aggregates)
      await rawDb
        .prepare(
          `INSERT INTO analytics_daily (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes)
           VALUES (?, ?, '', '', '', '', '', ?, ?)
           ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
           DO UPDATE SET
             requests = requests + excluded.requests,
             bandwidth_bytes = bandwidth_bytes + excluded.bandwidth_bytes`
        )
        .bind(row.owner, date, row.requests, row.bandwidthBytes)
        .run();
    }

    // Snapshot storage usage for ALL users with images (not just those with traffic)
    // This ensures storage timeline is complete even for users with no requests
    const allOwnersWithImages: any = await rawDb
      .prepare(`SELECT DISTINCT owner FROM images WHERE uploaded = 1 AND deleted_at IS NULL`)
      .all();

    const allOwners = new Set([
      ...uniqueOwners,
      ...(allOwnersWithImages.results || []).map((r: any) => r.owner),
    ]);

    logger.info('Snapshotting storage for users', { uniqueOwnersCount: allOwners.size });

    const { getStorageUsage } = await import('./storage');
    for (const owner of allOwners) {
      try {
        const storage = await getStorageUsage(_drizzleDb, owner);

        // Ensure user totals row exists, then update storage fields
        await rawDb
          .prepare(
            `INSERT INTO analytics_daily (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes, total_images, total_bytes)
             VALUES (?, ?, '', '', '', '', '', 0, 0, ?, ?)
             ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
             DO UPDATE SET total_images = ?, total_bytes = ?`
          )
          .bind(
            owner,
            date,
            storage.total_images,
            storage.total_bytes,
            storage.total_images,
            storage.total_bytes
          )
          .run();
      } catch (error) {
        logger.error('Failed to snapshot storage for owner', error, { owner, date });
        // Continue with other owners
      }
    }

    // Update metadata to track last aggregation
    await updateAggregationMetadata(rawDb, date, rows.length);

    logger.info('Successfully aggregated analytics data', {
      rowsAggregated: rows.length,
      recordsInserted: insertedCount,
      date,
    });

    // Check if we should run monthly aggregation (on 1st of month)
    const yearMonth = shouldRunMonthlyAggregation(date);
    let monthlyRollupRows: number | undefined;

    if (yearMonth) {
      try {
        monthlyRollupRows = await aggregateMonthlyData(rawDb, yearMonth);
        logger.info('Monthly rollup completed', { yearMonth, rowsAffected: monthlyRollupRows });
      } catch (error) {
        logger.error('Monthly rollup failed (non-fatal)', error, { yearMonth });
      }
    }

    return {
      rowsAggregated: rows.length,
      rowsInserted: insertedCount,
      ...(monthlyRollupRows !== undefined && { monthlyRollupRows }),
    };
  } catch (error) {
    logger.error('Failed to aggregate analytics data', error, { date });
    throw error;
  }
}
