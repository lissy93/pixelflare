/**
 * Analytics Service - Aggregate and query analytics data
 *
 * Provides functions to:
 * - Get user-level usage stats (bandwidth, requests)
 * - Get per-image consumption stats
 * - Aggregate Analytics Engine data to D1 for long-term storage
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- Analytics Engine GraphQL responses are dynamically typed */

import { images } from '@database';
import { and, eq, isNull } from 'drizzle-orm';
import type { Env } from '@pixflare/shared/types';
import { getCurrentDateUTC, getDateDaysAgo, isAnalyticsEnabled } from '@/lib/analytics';
import { logger } from '@/lib/logger';

// Define types inline to avoid module resolution issues
interface UsageStatsResource {
  enabled: boolean;
  period: { start: string; end: string; days: number };
  storage: { total_images: number; total_bytes: number };
  bandwidth: { total_bytes: number; by_day?: Array<{ date: string; bytes: number }>; by_variant_by_day?: Array<{ date: string; variant: string; bytes: number }> };
  requests: { total_count: number; by_day?: Array<{ date: string; count: number }>; by_country?: Record<string, number> };
  image_flow?: Array<{ owner: string; album_slug: string; filename: string; image_id: string; variant: string; requests: number }>;
}

interface ImageStatsResource {
  enabled: boolean;
  image_id: string;
  period: { start: string; end: string; days: number };
  bandwidth: {
    total_bytes: number;
    by_variant: Record<string, number>;
    by_day?: Array<{ date: string; bytes: number }>;
  };
  requests: {
    total_count: number;
    by_variant: Record<string, number>;
    by_country?: Record<string, number>;
    by_day?: Array<{ date: string; count: number }>;
  };
}

/**
 * Get user's total storage usage from D1
 * Uses Drizzle ORM for querying
 */
export async function getStorageUsage(
  drizzleDb: any,
  owner: string
): Promise<{ total_images: number; total_bytes: number }> {
  const result = await drizzleDb
    .select({ bytes: images.size_bytes })
    .from(images)
    .where(and(eq(images.owner, owner), eq(images.uploaded, 1), isNull(images.deleted_at)))
    .all();

  const total_images = result.length;
  const total_bytes = result.reduce((acc: number, row: any) => acc + (row.bytes || 0), 0);

  return { total_images, total_bytes };
}

/**
 * Get user's overall usage statistics
 * Queries D1 analytics_daily table for aggregated data
 */
export async function getUserUsageStats(
  env: Env,
  drizzleDb: any,
  rawDb: any,
  owner: string,
  days: number = 30,
  offset: number = 0
): Promise<UsageStatsResource> {
  const enabled = isAnalyticsEnabled(env);
  const endDate = offset === 0 ? getCurrentDateUTC() : getDateDaysAgo(offset);
  const startDate = getDateDaysAgo(days + offset - 1); // -1 because we include the end date

  // Get storage usage from images table
  const storage = await getStorageUsage(drizzleDb, owner);

  if (!enabled) {
    return {
      enabled: false,
      period: { start: startDate, end: endDate, days },
      storage,
      bandwidth: { total_bytes: 0 },
      requests: { total_count: 0 },
    };
  }

  // Query D1 analytics_daily for user totals (where image_id is empty string)
  // User totals are pre-aggregated daily across all images
  const dailyStats: any = await rawDb
    .prepare(
      `
      SELECT
        date,
        SUM(bandwidth_bytes) as bytes,
        SUM(requests) as count
      FROM analytics_daily
      WHERE owner = ?
        AND date >= ?
        AND date <= ?
        AND image_id = ''
        AND variant = ''
        AND country = ''
      GROUP BY date
      ORDER BY date ASC
    `
    )
    .bind(owner, startDate, endDate)
    .all();

  const by_day = dailyStats.results || [];
  const total_bytes = by_day.reduce((acc: number, row: any) => acc + (row.bytes || 0), 0);
  const total_count = by_day.reduce((acc: number, row: any) => acc + (row.count || 0), 0);

  // Query for variant breakdown by day
  const variantStats: any = await rawDb
    .prepare(
      `
      SELECT
        date,
        CASE
          WHEN variant = '' OR variant = 'original' THEN 'original'
          ELSE variant
        END as variant,
        SUM(bandwidth_bytes) as bytes
      FROM analytics_daily
      WHERE owner = ?
        AND date >= ?
        AND date <= ?
        AND image_id != ''
      GROUP BY date, variant
      ORDER BY date ASC, variant ASC
    `
    )
    .bind(owner, startDate, endDate)
    .all();

  const by_variant_by_day = (variantStats.results || []).map((row: any) => ({
    date: row.date,
    variant: row.variant,
    bytes: row.bytes,
  }));

  // Query for country breakdown
  const countryStats: any = await rawDb
    .prepare(
      `
      SELECT
        country,
        SUM(requests) as count
      FROM analytics_daily
      WHERE owner = ?
        AND date >= ?
        AND date <= ?
        AND image_id != ''
        AND country != ''
      GROUP BY country
      ORDER BY count DESC
    `
    )
    .bind(owner, startDate, endDate)
    .all();

  const by_country: Record<string, number> = {};
  for (const row of (countryStats.results || []) as any[]) {
    by_country[row.country] = row.count;
  }

  return {
    enabled: true,
    period: { start: startDate, end: endDate, days },
    storage,
    bandwidth: {
      total_bytes,
      by_day: by_day.map((row: any) => ({ date: row.date, bytes: row.bytes })),
      by_variant_by_day,
    },
    requests: {
      total_count,
      by_day: by_day.map((row: any) => ({ date: row.date, count: row.count })),
      by_country,
    },
  };
}

/**
 * Get image request flows for Sankey diagram
 * Returns top images by request count with album and variant breakdown
 */
export async function getImageFlows(
  env: Env,
  rawDb: any,
  owner: string,
  days: number = 30,
  offset: number = 0,
  limit: number = 100
): Promise<Array<{
  owner: string;
  album_slug: string;
  filename: string;
  image_id: string;
  variant: string;
  requests: number;
}>> {
  const enabled = isAnalyticsEnabled(env);

  if (!enabled) {
    return [];
  }

  const endDate = offset === 0 ? getCurrentDateUTC() : getDateDaysAgo(offset);
  const startDate = getDateDaysAgo(days + offset - 1);

  // Query for top images flow (for Sankey diagram)
  // Get top images by request count, with their album and variant breakdown
  const topImagesFlow: any = await rawDb
    .prepare(
      `
      SELECT
        i.owner,
        i.album_slug,
        i.filename,
        i.id as image_id,
        a.variant,
        SUM(a.requests) as requests
      FROM analytics_daily a
      JOIN images i ON a.image_id = i.id
      WHERE a.owner = ?
        AND a.date >= ?
        AND a.date <= ?
        AND a.image_id != ''
      GROUP BY i.id, a.variant
      ORDER BY requests DESC
      LIMIT ?
    `
    )
    .bind(owner, startDate, endDate, limit)
    .all();

  return (topImagesFlow.results || []) as Array<{
    owner: string;
    album_slug: string;
    filename: string;
    image_id: string;
    variant: string;
    requests: number;
  }>;
}

/**
 * Get per-image consumption statistics
 * Includes breakdown by variant and country
 */
export async function getImageStats(
  env: Env,
  _drizzleDb: any,
  rawDb: any,
  imageId: string,
  days: number = 30,
  offset: number = 0
): Promise<ImageStatsResource> {
  const enabled = isAnalyticsEnabled(env);
  const endDate = offset === 0 ? getCurrentDateUTC() : getDateDaysAgo(offset);
  const startDate = getDateDaysAgo(days + offset - 1);

  if (!enabled) {
    return {
      enabled: false,
      image_id: imageId,
      period: { start: startDate, end: endDate, days },
      bandwidth: { total_bytes: 0, by_variant: {} },
      requests: { total_count: 0, by_variant: {} },
    };
  }

  // Query D1 analytics_daily for this specific image
  const dailyStats: any = await rawDb
    .prepare(
      `
      SELECT
        date,
        variant,
        country,
        SUM(bandwidth_bytes) as bytes,
        SUM(requests) as count
      FROM analytics_daily
      WHERE image_id = ?
        AND date >= ?
        AND date <= ?
      GROUP BY date, variant, country
      ORDER BY date ASC
    `
    )
    .bind(imageId, startDate, endDate)
    .all();

  const rows = dailyStats.results || [];

  // Aggregate totals
  const total_bytes = rows.reduce((acc: number, row: any) => acc + (row.bytes || 0), 0);
  const total_count = rows.reduce((acc: number, row: any) => acc + (row.count || 0), 0);

  // Aggregate by variant
  const by_variant_bytes: Record<string, number> = {};
  const by_variant_count: Record<string, number> = {};
  for (const row of rows as any[]) {
    by_variant_bytes[row.variant] = (by_variant_bytes[row.variant] || 0) + row.bytes;
    by_variant_count[row.variant] = (by_variant_count[row.variant] || 0) + row.count;
  }

  // Aggregate by country
  const by_country: Record<string, number> = {};
  for (const row of rows as any[]) {
    by_country[row.country] = (by_country[row.country] || 0) + row.count;
  }

  // Aggregate by day
  const by_day_map = new Map<string, { bytes: number; count: number }>();
  for (const row of rows as any[]) {
    const existing = by_day_map.get(row.date) || { bytes: 0, count: 0 };
    by_day_map.set(row.date, {
      bytes: existing.bytes + row.bytes,
      count: existing.count + row.count,
    });
  }
  const by_day = Array.from(by_day_map.entries()).map(([date, data]: [string, any]) => ({
    date,
    bytes: data.bytes,
  }));

  return {
    enabled: true,
    image_id: imageId,
    period: { start: startDate, end: endDate, days },
    bandwidth: {
      total_bytes,
      by_variant: by_variant_bytes,
      by_day,
    },
    requests: {
      total_count,
      by_variant: by_variant_count,
      by_country,
      by_day: by_day.map((row) => ({ date: row.date, count: by_day_map.get(row.date)!.count })),
    },
  };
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
          `INSERT INTO analytics_daily (owner, date, image_id, variant, country, requests, bandwidth_bytes)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (owner, date, image_id, variant, country)
           DO UPDATE SET
             requests = requests + excluded.requests,
             bandwidth_bytes = bandwidth_bytes + excluded.bandwidth_bytes`
        )
        .bind(date, row.owner, row.imageId, row.variant, row.country, row.requests, row.bandwidthBytes)
        .run();

      insertedCount++;

      // Also update user totals (empty strings for aggregates)
      await rawDb
        .prepare(
          `INSERT INTO analytics_daily (owner, date, image_id, variant, country, requests, bandwidth_bytes)
           VALUES (?, ?, '', '', '', ?, ?)
           ON CONFLICT (owner, date, image_id, variant, country)
           DO UPDATE SET
             requests = requests + excluded.requests,
             bandwidth_bytes = bandwidth_bytes + excluded.bandwidth_bytes`
        )
        .bind(date, row.owner, row.requests, row.bandwidthBytes)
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

/**
 * Update analytics metadata table with aggregation status
 */
async function updateAggregationMetadata(rawDb: any, date: string, rowCount: number): Promise<void> {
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
