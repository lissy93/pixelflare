/**
 * Analytics Service - Image Statistics
 *
 * Functions for querying per-image consumption stats and flows
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- Analytics data is dynamically typed from D1 */

import type { Env, ImageStatsResource, ImageFlowRow } from '@pixflare/shared/types';
import { getCurrentDateUTC, getDateDaysAgo, isAnalyticsEnabled } from '@/lib/analytics';
import { getRolledUpDays, imageRowsQuery, selectedImageRowsQuery } from './rollups';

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
): Promise<ImageFlowRow[]> {
  const enabled = isAnalyticsEnabled(env);

  if (!enabled) {
    return [];
  }

  const endDate = offset === 0 ? getCurrentDateUTC() : getDateDaysAgo(offset);
  const startDate = getDateDaysAgo(days + offset - 1);
  const rolledUp = await getRolledUpDays(rawDb);
  const { sql, params } = imageRowsQuery(owner, { startDate, endDate, rolledUp });

  // Totals first, so the images join only touches one row per image and variant
  const topImagesFlow: any = await rawDb
    .prepare(
      `
      SELECT i.owner, i.album_slug, i.filename, i.id as image_id, t.variant, t.requests
      FROM (
        SELECT image_id, variant, SUM(requests) as requests
        FROM (${sql})
        GROUP BY image_id, variant
      ) t
      JOIN images i ON i.id = t.image_id
      ORDER BY t.requests DESC
      LIMIT ?
    `
    )
    .bind(...params, limit)
    .all();

  return (topImagesFlow.results || []) as ImageFlowRow[];
}

/**
 * Get summary stats (totals only) for multiple images, mostly from the image rollup
 * Returns total_count and total_bytes per image, with no breakdowns
 */
export async function getImageStatsSummaryBatch(
  env: Env,
  rawDb: any,
  owner: string,
  imageIds: string[],
  days: number = 30,
  offset: number = 0
): Promise<ImageStatsResource[]> {
  const enabled = isAnalyticsEnabled(env);
  const endDate = offset === 0 ? getCurrentDateUTC() : getDateDaysAgo(offset);
  const startDate = getDateDaysAgo(days + offset - 1);

  if (!enabled || imageIds.length === 0) {
    return imageIds.map((id) => ({
      enabled: false,
      image_id: id,
      period: { start: startDate, end: endDate, days },
      bandwidth: { total_bytes: 0, by_variant: {}, by_format: {} },
      requests: { total_count: 0, by_variant: {}, by_format: {} },
    }));
  }

  const rolledUp = await getRolledUpDays(rawDb);
  const { sql, params } = selectedImageRowsQuery(owner, imageIds, { startDate, endDate, rolledUp });
  const result: any = await rawDb
    .prepare(
      `SELECT image_id, SUM(requests) AS total_count, SUM(bandwidth_bytes) AS total_bytes
       FROM (${sql})
       GROUP BY image_id`
    )
    .bind(...params)
    .all();

  const rows = result.results || [];
  const statsMap = new Map<string, { total_count: number; total_bytes: number }>();
  for (const row of rows as any[]) {
    statsMap.set(row.image_id, {
      total_count: row.total_count || 0,
      total_bytes: row.total_bytes || 0,
    });
  }

  return imageIds.map((id) => {
    const s = statsMap.get(id);
    return {
      enabled: true,
      image_id: id,
      period: { start: startDate, end: endDate, days },
      bandwidth: { total_bytes: s?.total_bytes || 0, by_variant: {}, by_format: {} },
      requests: { total_count: s?.total_count || 0, by_variant: {}, by_format: {} },
    };
  });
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
      bandwidth: { total_bytes: 0, by_variant: {}, by_format: {} },
      requests: { total_count: 0, by_variant: {}, by_format: {} },
    };
  }

  // This image's rows, repeating image_id != '' so the partial image index gets used
  const dailyStats: any = await rawDb
    .prepare(
      `
      SELECT
        date,
        variant,
        requested_format,
        country,
        SUM(bandwidth_bytes) as bytes,
        SUM(requests) as count
      FROM analytics_daily
      WHERE image_id = ?
        AND image_id != ''
        AND date >= ?
        AND date <= ?
      GROUP BY date, variant, requested_format, country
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

  // Aggregate by format
  const by_format_bytes: Record<string, number> = {};
  const by_format_count: Record<string, number> = {};
  for (const row of rows as any[]) {
    const format = row.requested_format === '' ? 'original' : row.requested_format;
    by_format_bytes[format] = (by_format_bytes[format] || 0) + row.bytes;
    by_format_count[format] = (by_format_count[format] || 0) + row.count;
  }

  // Aggregate by country
  const by_country: Record<string, number> = {};
  for (const row of rows as any[]) {
    by_country[row.country] = (by_country[row.country] || 0) + row.count;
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
      WHERE image_id = ?
        AND image_id != ''
        AND date >= ?
        AND date <= ?
        AND referrer != ''
      GROUP BY referrer
      ORDER BY count DESC
      LIMIT 50
    `
    )
    .bind(imageId, startDate, endDate)
    .all();

  const by_referrer = (referrerStats.results || []).map((row: any) => ({
    referrer: row.referrer,
    count: row.count,
    bandwidth_bytes: row.bandwidth_bytes,
  }));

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
      by_format: by_format_bytes,
      by_day,
    },
    requests: {
      total_count,
      by_variant: by_variant_count,
      by_format: by_format_count,
      by_country,
      by_referrer,
      by_day: by_day.map((row) => ({ date: row.date, count: by_day_map.get(row.date)!.count })),
    },
  };
}
