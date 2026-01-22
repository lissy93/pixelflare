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

/**
 * Extract domain from referrer URL for grouping
 * Returns 'Direct' for empty/direct referrers
 */
function extractDomain(referrer: string): string {
  if (!referrer || referrer === 'Direct' || referrer === '') {
    return 'Direct';
  }

  try {
    const url = new URL(referrer);
    let domain = url.hostname;
    // Remove www. prefix for cleaner display
    if (domain.startsWith('www.')) {
      domain = domain.slice(4);
    }
    return domain;
  } catch {
    // If URL parsing fails, return as-is
    return referrer;
  }
}

/**
 * Get top referrers' request counts over time (grouped by domain)
 * Returns daily breakdown for the top N referrer domains
 *
 * @param topN Number of top referrer domains to include (default: 10)
 */
export async function getReferrerTimeline(
  rawDb: any,
  owner: string,
  days: number = 30,
  offset: number = 0,
  topN: number = 10
): Promise<Array<{ date: string; domain: string; requests: number }>> {
  const endDate = offset === 0 ? getCurrentDateUTC() : getDateDaysAgo(offset);
  const startDate = getDateDaysAgo(days + offset - 1);

  // Get all referrer data for the period
  const allReferrers: any = await rawDb
    .prepare(
      `
      SELECT
        date,
        referrer,
        SUM(requests) as requests
      FROM analytics_daily
      WHERE owner = ?
        AND date >= ?
        AND date <= ?
        AND image_id != ''
        AND referrer != ''
      GROUP BY date, referrer
      ORDER BY date ASC
    `
    )
    .bind(owner, startDate, endDate)
    .all();

  const results = allReferrers.results || [];
  if (results.length === 0) {
    return [];
  }

  // Group by domain and aggregate
  const domainMap = new Map<string, Map<string, number>>();
  const domainTotals = new Map<string, number>();

  for (const row of results as any[]) {
    const domain = extractDomain(row.referrer);
    const date = row.date;
    const requests = row.requests;

    if (!domainMap.has(domain)) {
      domainMap.set(domain, new Map());
      domainTotals.set(domain, 0);
    }

    const dateMap = domainMap.get(domain)!;
    dateMap.set(date, (dateMap.get(date) || 0) + requests);
    domainTotals.set(domain, domainTotals.get(domain)! + requests);
  }

  // Get top N domains by total requests
  const topDomains = Array.from(domainTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([domain]) => domain);

  // Build timeline for top domains
  const timeline: Array<{ date: string; domain: string; requests: number }> = [];
  for (const domain of topDomains) {
    const dateMap = domainMap.get(domain)!;
    for (const [date, requests] of dateMap.entries()) {
      timeline.push({ date, domain, requests });
    }
  }

  return timeline.sort((a, b) => a.date.localeCompare(b.date));
}
