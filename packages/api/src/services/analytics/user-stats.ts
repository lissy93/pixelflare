/**
 * Analytics Service - User Usage Statistics
 *
 * Functions for querying user-level usage stats (bandwidth, requests)
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- Analytics data is dynamically typed from D1 */

import type { Env, UsageStatsResource } from '@pixflare/shared/types';
import { getCurrentDateUTC, getDateDaysAgo, isAnalyticsEnabled } from '@/lib/analytics';
import { extractDomain } from '@/lib/analytics-utils';
import { getStorageUsage } from './storage';

/**
 * Get user's overall usage statistics
 * Queries D1 analytics_daily table for aggregated data
 *
 * @param simple If true, returns only daily arrays without country/referrer/variant breakdowns
 */
export async function getUserUsageStats(
  env: Env,
  drizzleDb: any,
  rawDb: any,
  owner: string,
  days: number = 30,
  offset: number = 0,
  simple: boolean = false,
  include?: Set<string>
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
        SUM(requests) as count,
        MAX(total_images) as total_images,
        MAX(total_bytes) as total_bytes
      FROM analytics_daily
      WHERE owner = ?
        AND date >= ?
        AND date <= ?
        AND image_id = ''
        AND variant = ''
        AND requested_format = ''
        AND country = ''
      GROUP BY date
      ORDER BY date ASC
    `
    )
    .bind(owner, startDate, endDate)
    .all();

  const by_day: any[] = Array.from(dailyStats.results || []);
  const total_bytes = by_day.reduce((acc: number, row: any) => acc + (row.bytes || 0), 0);
  const total_count = by_day.reduce((acc: number, row: any) => acc + (row.count || 0), 0);

  // Extract storage timeline from daily stats
  // Note: Includes days with 0 values as these are valid snapshots
  const storage_by_day = by_day.map((row: any) => ({
    date: row.date,
    images: row.total_images || 0,
    bytes: row.total_bytes || 0,
  }));

  // Get latest storage snapshot from analytics or fall back to current storage
  // Use > 0 check to ensure we don't use 0 values before aggregation runs
  const latestStorageSnapshot =
    storage_by_day.length > 0 ? storage_by_day[storage_by_day.length - 1] : null;
  const storageWithTimeline = {
    total_images:
      latestStorageSnapshot?.images && latestStorageSnapshot.images > 0
        ? latestStorageSnapshot.images
        : storage.total_images,
    total_bytes:
      latestStorageSnapshot?.bytes && latestStorageSnapshot.bytes > 0
        ? latestStorageSnapshot.bytes
        : storage.total_bytes,
    by_day: storage_by_day.length > 0 ? storage_by_day : undefined,
  };

  // In simple mode, skip expensive queries and return only daily arrays.
  // For dates older than the ~90-day daily retention window, fill in from analytics_monthly.
  if (simple) {
    // Find year-months that have no daily rows (cleaned up after monthly rollup)
    const presentMonths = new Set<string>(by_day.map((row: any) => row.date.substring(0, 7)));
    const absentMonths: string[] = [];
    let curYear = parseInt(startDate.substring(0, 4));
    let curMonth = parseInt(startDate.substring(5, 7));
    const endYear = parseInt(endDate.substring(0, 4));
    const endMonth = parseInt(endDate.substring(5, 7));
    while (curYear < endYear || (curYear === endYear && curMonth <= endMonth)) {
      const ym = `${curYear}-${String(curMonth).padStart(2, '0')}`;
      if (!presentMonths.has(ym)) absentMonths.push(ym);
      curMonth++;
      if (curMonth > 12) {
        curMonth = 1;
        curYear++;
      }
    }

    if (absentMonths.length > 0) {
      // Fetch monthly rollup totals for months with no daily rows.
      // Use a range query (>= / <=) instead of IN(...) to avoid D1's 100-variable limit,
      // which would be exceeded for users with many months of history.
      const absentSet = new Set(absentMonths);
      const startYearMonth = startDate.substring(0, 7);
      const endYearMonth = endDate.substring(0, 7);
      const monthlyStats: any = await rawDb
        .prepare(
          `SELECT year_month, requests, bandwidth_bytes
           FROM analytics_monthly
           WHERE owner = ? AND year_month >= ? AND year_month <= ?
           ORDER BY year_month ASC`
        )
        .bind(owner, startYearMonth, endYearMonth)
        .all();

      // Distribute each absent month's total evenly across its days as synthetic entries
      for (const row of (monthlyStats.results || []).filter((r: any) =>
        absentSet.has(r.year_month)
      ) as any[]) {
        const [y, m] = row.year_month.split('-').map(Number);
        const daysInMonth = new Date(y, m, 0).getDate();
        const dailyBytes = Math.round(row.bandwidth_bytes / daysInMonth);
        const dailyCount = Math.round(row.requests / daysInMonth);
        for (let d = 1; d <= daysInMonth; d++) {
          const date = `${row.year_month}-${String(d).padStart(2, '0')}`;
          if (date >= startDate && date <= endDate) {
            by_day.push({
              date,
              bytes: dailyBytes,
              count: dailyCount,
              total_images: 0,
              total_bytes: 0,
            });
          }
        }
      }
      by_day.sort((a: any, b: any) => a.date.localeCompare(b.date));
    }

    const simple_total_bytes = by_day.reduce((acc: number, row: any) => acc + (row.bytes || 0), 0);
    const simple_total_count = by_day.reduce((acc: number, row: any) => acc + (row.count || 0), 0);

    return {
      enabled: true,
      period: { start: startDate, end: endDate, days },
      storage: storageWithTimeline,
      bandwidth: {
        total_bytes: simple_total_bytes,
        by_day: by_day.map((row: any) => ({ date: row.date, bytes: row.bytes })),
      },
      requests: {
        total_count: simple_total_count,
        by_day: by_day.map((row: any) => ({ date: row.date, count: row.count })),
      },
    };
  }

  // When include is undefined, include everything (backward compatible)
  // When include is a Set, only run queries for listed sections
  const shouldInclude = (section: string) => include === undefined || include.has(section);

  // Query for variant breakdown by day
  let by_variant_by_day_bandwidth: any[] = [];
  let by_variant_by_day_requests: any[] = [];

  if (shouldInclude('variant')) {
    const variantStats: any = await rawDb
      .prepare(
        `
        SELECT
          date,
          CASE
            WHEN variant = '' OR variant = 'original' THEN 'original'
            ELSE variant
          END as variant,
          SUM(bandwidth_bytes) as bytes,
          SUM(requests) as count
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

    by_variant_by_day_bandwidth = (variantStats.results || []).map((row: any) => ({
      date: row.date,
      variant: row.variant,
      bytes: row.bytes,
    }));

    by_variant_by_day_requests = (variantStats.results || []).map((row: any) => ({
      date: row.date,
      variant: row.variant,
      count: row.count,
    }));
  }

  // Query for format breakdown by day
  let by_format_by_day_bandwidth: any[] = [];
  let by_format_by_day_requests: any[] = [];
  const by_format: Record<string, number> = {};

  if (shouldInclude('format')) {
    const formatStats: any = await rawDb
      .prepare(
        `
        SELECT
          date,
          CASE
            WHEN requested_format = '' THEN 'original'
            ELSE requested_format
          END as format,
          SUM(bandwidth_bytes) as bytes,
          SUM(requests) as count
        FROM analytics_daily
        WHERE owner = ?
          AND date >= ?
          AND date <= ?
          AND image_id != ''
        GROUP BY date, requested_format
        ORDER BY date ASC, requested_format ASC
      `
      )
      .bind(owner, startDate, endDate)
      .all();

    by_format_by_day_bandwidth = (formatStats.results || []).map((row: any) => ({
      date: row.date,
      format: row.format,
      bytes: row.bytes,
    }));

    by_format_by_day_requests = (formatStats.results || []).map((row: any) => ({
      date: row.date,
      format: row.format,
      count: row.count,
    }));

    for (const row of (formatStats.results || []) as any[]) {
      const format = row.format;
      by_format[format] = (by_format[format] || 0) + row.count;
    }
  }

  // Query for country breakdown
  const by_country: Record<string, number> = {};

  if (shouldInclude('country')) {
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

    for (const row of (countryStats.results || []) as any[]) {
      by_country[row.country] = row.count;
    }
  }

  // Query for referrer breakdown (top 50 URLs to allow for domain grouping)
  let by_referrer: any[] = [];

  if (shouldInclude('referrer')) {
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

    by_referrer = (referrerStats.results || []).map((row: any) => ({
      referrer: row.referrer,
      count: row.count,
      bandwidth_bytes: row.bandwidth_bytes,
    }));
  }

  return {
    enabled: true,
    period: { start: startDate, end: endDate, days },
    storage: storageWithTimeline,
    bandwidth: {
      total_bytes,
      by_day: by_day.map((row: any) => ({ date: row.date, bytes: row.bytes })),
      by_variant_by_day: by_variant_by_day_bandwidth,
      by_format_by_day: by_format_by_day_bandwidth,
    },
    requests: {
      total_count,
      by_day: by_day.map((row: any) => ({ date: row.date, count: row.count })),
      by_variant_by_day: by_variant_by_day_requests,
      by_format_by_day: by_format_by_day_requests,
      by_format,
      by_country,
      by_referrer,
    },
  };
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
): Promise<Array<{ date: string; domain: string; requests: number; bandwidth_bytes: number }>> {
  const endDate = offset === 0 ? getCurrentDateUTC() : getDateDaysAgo(offset);
  const startDate = getDateDaysAgo(days + offset - 1);

  // Get all referrer data for the period
  const allReferrers: any = await rawDb
    .prepare(
      `
      SELECT
        date,
        referrer,
        SUM(requests) as requests,
        SUM(bandwidth_bytes) as bandwidth_bytes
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
  const domainMap = new Map<string, Map<string, { requests: number; bandwidth_bytes: number }>>();
  const domainTotals = new Map<string, number>();

  for (const row of results as any[]) {
    const domain = extractDomain(row.referrer);
    const date = row.date;
    const requests = row.requests;
    const bandwidth_bytes = row.bandwidth_bytes;

    if (!domainMap.has(domain)) {
      domainMap.set(domain, new Map());
      domainTotals.set(domain, 0);
    }

    const dateMap = domainMap.get(domain)!;
    const existing = dateMap.get(date) || { requests: 0, bandwidth_bytes: 0 };
    dateMap.set(date, {
      requests: existing.requests + requests,
      bandwidth_bytes: existing.bandwidth_bytes + bandwidth_bytes,
    });
    domainTotals.set(domain, domainTotals.get(domain)! + requests);
  }

  // Get top N domains by total requests
  const topDomains = Array.from(domainTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([domain]) => domain);

  // Build timeline for top domains
  const timeline: Array<{
    date: string;
    domain: string;
    requests: number;
    bandwidth_bytes: number;
  }> = [];
  for (const domain of topDomains) {
    const dateMap = domainMap.get(domain)!;
    for (const [date, data] of dateMap.entries()) {
      timeline.push({
        date,
        domain,
        requests: data.requests,
        bandwidth_bytes: data.bandwidth_bytes,
      });
    }
  }

  return timeline.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Get top countries' request and bandwidth counts over time
 * Returns daily breakdown for the top N countries
 *
 * @param topN Number of top countries to include (default: 10)
 */
export async function getCountryTimeline(
  rawDb: any,
  owner: string,
  days: number = 30,
  offset: number = 0,
  topN: number = 10
): Promise<
  Array<{ date: string; country_code: string; requests: number; bandwidth_bytes: number }>
> {
  const endDate = offset === 0 ? getCurrentDateUTC() : getDateDaysAgo(offset);
  const startDate = getDateDaysAgo(days + offset - 1);

  // Get all country data for the period
  const allCountries: any = await rawDb
    .prepare(
      `
      SELECT
        date,
        country,
        SUM(requests) as requests,
        SUM(bandwidth_bytes) as bandwidth_bytes
      FROM analytics_daily
      WHERE owner = ?
        AND date >= ?
        AND date <= ?
        AND image_id != ''
        AND country != ''
      GROUP BY date, country
      ORDER BY date ASC
    `
    )
    .bind(owner, startDate, endDate)
    .all();

  const results = allCountries.results || [];
  if (results.length === 0) {
    return [];
  }

  // Aggregate by country
  const countryMap = new Map<string, Map<string, { requests: number; bandwidth: number }>>();
  const countryTotals = new Map<string, number>();

  for (const row of results as any[]) {
    const country = row.country;
    const date = row.date;
    const requests = row.requests;
    const bandwidth = row.bandwidth_bytes;

    if (!countryMap.has(country)) {
      countryMap.set(country, new Map());
      countryTotals.set(country, 0);
    }

    const dateMap = countryMap.get(country)!;
    const existing = dateMap.get(date) || { requests: 0, bandwidth: 0 };
    dateMap.set(date, {
      requests: existing.requests + requests,
      bandwidth: existing.bandwidth + bandwidth,
    });
    countryTotals.set(country, countryTotals.get(country)! + requests);
  }

  // Get top N countries by total requests
  const topCountries = Array.from(countryTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([country]) => country);

  // Build timeline for top countries
  const timeline: Array<{
    date: string;
    country_code: string;
    requests: number;
    bandwidth_bytes: number;
  }> = [];
  for (const country of topCountries) {
    const dateMap = countryMap.get(country)!;
    for (const [date, data] of dateMap.entries()) {
      timeline.push({
        date,
        country_code: country,
        requests: data.requests,
        bandwidth_bytes: data.bandwidth,
      });
    }
  }

  return timeline.sort((a, b) => a.date.localeCompare(b.date));
}
