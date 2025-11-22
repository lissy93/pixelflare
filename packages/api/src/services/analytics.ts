/**
 * Analytics Service - Aggregate and query analytics data
 *
 * Provides functions to:
 * - Get user-level usage stats (bandwidth, requests)
 * - Get per-image consumption stats
 * - Aggregate Analytics Engine data to D1 for long-term storage
 */

import { and, eq, isNull } from 'drizzle-orm';
import type { Env } from '@pixflare/shared/types';
import { images } from '../../../database/schema';
import { getCurrentDateUTC, getDateDaysAgo, isAnalyticsEnabled } from '@/lib/analytics';

// Define types inline to avoid module resolution issues
interface UsageStatsResource {
  enabled: boolean;
  period: { start: string; end: string; days: number };
  storage: { total_images: number; total_bytes: number };
  bandwidth: { total_bytes: number; by_day?: Array<{ date: string; bytes: number }> };
  requests: { total_count: number; by_day?: Array<{ date: string; count: number }> };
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
  days: number = 30
): Promise<UsageStatsResource> {
  const enabled = isAnalyticsEnabled(env);
  const endDate = getCurrentDateUTC();
  const startDate = getDateDaysAgo(days - 1); // -1 because we include today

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

  return {
    enabled: true,
    period: { start: startDate, end: endDate, days },
    storage,
    bandwidth: {
      total_bytes,
      by_day: by_day.map((row: any) => ({ date: row.date, bytes: row.bytes })),
    },
    requests: {
      total_count,
      by_day: by_day.map((row: any) => ({ date: row.date, count: row.count })),
    },
  };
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
  days: number = 30
): Promise<ImageStatsResource> {
  const enabled = isAnalyticsEnabled(env);
  const endDate = getCurrentDateUTC();
  const startDate = getDateDaysAgo(days - 1);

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
 * Note: Direct Analytics Engine SQL queries require HTTP API access with account ID and token.
 * In production, this would be called from a scheduled worker with proper credentials.
 * For now, this is a placeholder that would need to be implemented with proper API access.
 */
export async function aggregateDailyToD1(
  env: Env,
  _drizzleDb: any,
  rawDb: any,
  date: string
): Promise<void> {
  if (!isAnalyticsEnabled(env)) {
    console.log('Analytics disabled, skipping aggregation');
    return;
  }

  // NOTE: This is a placeholder implementation
  // In production, you would:
  // 1. Use Cloudflare API to query Analytics Engine with SQL
  // 2. Group by owner, image_id, variant, country
  // 3. Insert/update records in analytics_daily table
  //
  // Example SQL query for Analytics Engine:
  // SELECT
  //   blob1 as owner,
  //   blob2 as image_id,
  //   blob3 as variant,
  //   blob5 as country,
  //   SUM(double1) as bandwidth_bytes,
  //   SUM(double2) as requests
  // FROM pixflare_cdn_metrics
  // WHERE timestamp >= '2025-01-01' AND timestamp < '2025-01-02'
  // GROUP BY owner, image_id, variant, country

  console.warn(
    `Aggregation for ${date} not implemented - requires Cloudflare API access from scheduled worker`
  );

  // Update metadata to track last aggregation
  await rawDb
    .prepare(`INSERT OR REPLACE INTO analytics_meta (key, value, updated_at) VALUES (?, ?, datetime('now'))`)
    .bind('last_aggregation_date', date)
    .run();
}
