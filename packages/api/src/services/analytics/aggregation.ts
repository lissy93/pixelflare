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
): Promise<{ rowsAggregated: number; rowsInserted: number }> {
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

    for (const row of rows) {
      // Skip empty rows
      if (!row.owner || !row.imageId) {
        continue;
      }

      // Insert per-image stats
      await rawDb
        .prepare(
          `INSERT INTO analytics_daily (owner, date, image_id, variant, country, referrer, requests, bandwidth_bytes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (owner, date, image_id, variant, country, referrer)
           DO UPDATE SET
             requests = requests + excluded.requests,
             bandwidth_bytes = bandwidth_bytes + excluded.bandwidth_bytes`
        )
        .bind(
          row.owner,
          date,
          row.imageId,
          row.variant,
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
          `INSERT INTO analytics_daily (owner, date, image_id, variant, country, referrer, requests, bandwidth_bytes)
           VALUES (?, ?, '', '', '', '', ?, ?)
           ON CONFLICT (owner, date, image_id, variant, country, referrer)
           DO UPDATE SET
             requests = requests + excluded.requests,
             bandwidth_bytes = bandwidth_bytes + excluded.bandwidth_bytes`
        )
        .bind(row.owner, date, row.requests, row.bandwidthBytes)
        .run();
    }

    // Update metadata to track last aggregation
    await updateAggregationMetadata(rawDb, date, rows.length);

    logger.info('Successfully aggregated analytics data', {
      rowsAggregated: rows.length,
      recordsInserted: insertedCount,
      date,
    });

    return { rowsAggregated: rows.length, rowsInserted: insertedCount };
  } catch (error) {
    logger.error('Failed to aggregate analytics data', error, { date });
    throw error;
  }
}
