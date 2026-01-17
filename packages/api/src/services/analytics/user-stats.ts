/**
 * Analytics Service - User Usage Statistics
 *
 * Functions for querying user-level usage stats (bandwidth, requests)
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- Analytics data is dynamically typed from D1 */

import type { Env } from '@pixflare/shared/types';
import { getStorageUsage } from './storage';
import type { UsageStatsResource } from './types';
import { getCurrentDateUTC, getDateDaysAgo, isAnalyticsEnabled } from '@/lib/analytics';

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

  // Query for referrer breakdown (top 50 URLs to allow for domain grouping)
  const referrerStats: any = await rawDb
    .prepare(
      `
      SELECT
        referrer,
        SUM(requests) as count,
        SUM(bandwidth_bytes) as bandwidth_bytes
      FROM analytics_daily
      WHERE owner = ?
        AND date >= ?
        AND date <= ?
        AND image_id != ''
        AND referrer != ''
      GROUP BY referrer
      ORDER BY count DESC
      LIMIT 50
    `
    )
    .bind(owner, startDate, endDate)
    .all();

  const by_referrer = (referrerStats.results || []).map((row: any) => ({
    referrer: row.referrer,
    count: row.count,
    bandwidth_bytes: row.bandwidth_bytes,
  }));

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
      by_referrer,
    },
  };
}
