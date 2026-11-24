/**
 * Analytics API Operations
 *
 * GET /v1/analytics/usage?days=30&offset=0 - Get user's overall usage stats
 * GET /v1/analytics/images/:id?days=30&offset=0 - Get per-image consumption stats
 * GET /v1/analytics/flows?days=30&offset=0&limit=10 - Get image request flows
 */

import { PAGINATION } from '@pixflare/config';
import type {
  UsageStatsResource,
  ImageStatsResource,
  UsageLimitInfo,
} from '@pixflare/shared/types';
import { apiRequest } from '../request';

/**
 * Image flow data for Sankey diagram
 */
export interface ImageFlowData {
  owner: string;
  album_slug: string;
  filename: string;
  image_id: string;
  variant: string;
  requests: number;
}

/**
 * Referrer timeline data point (grouped by domain)
 */
export interface ReferrerTimelineData {
  date: string; // YYYY-MM-DD
  domain: string;
  requests: number;
  bandwidth_bytes: number;
}

/**
 * Country timeline data point
 */
export interface CountryTimelineData {
  date: string; // YYYY-MM-DD
  country_code: string; // ISO 3166-1 alpha-2 code
  requests: number;
  bandwidth_bytes: number;
}

/**
 * Get user's overall usage statistics
 */
export async function getUserUsageStats(
  days: number = 30,
  offset: number = 0,
  include?: string[]
): Promise<UsageStatsResource> {
  const params = new URLSearchParams({ days: String(days), offset: String(offset) });
  if (include !== undefined) params.set('include', include.join(','));
  return apiRequest<UsageStatsResource>(`/v1/analytics/usage?${params}`, {
    method: 'GET',
  });
}

/**
 * Get user's daily usage statistics in simple mode
 * Returns only daily arrays without breakdowns, optimized for calendar heatmaps
 * Allows much larger time ranges (up to 10000 days)
 */
export async function getUserUsageStatsSimple(
  days: number = 9999,
  offset: number = 0
): Promise<UsageStatsResource> {
  return apiRequest<UsageStatsResource>(
    `/v1/analytics/usage?days=${days}&offset=${offset}&simple=true`,
    {
      method: 'GET',
    }
  );
}

/**
 * Get per-image consumption statistics
 */
export async function getImageStats(
  imageId: string,
  days: number = 30,
  offset: number = 0
): Promise<ImageStatsResource> {
  return apiRequest<ImageStatsResource>(
    `/v1/analytics/images/${imageId}?days=${days}&offset=${offset}`,
    {
      method: 'GET',
    }
  );
}

/**
 * Get stats for multiple images in single request
 */
export async function getImageStatsBatch(
  imageIds: string[],
  days: number = 30,
  offset: number = 0,
  options?: { fields?: 'summary' | 'standard' }
): Promise<ImageStatsResource[]> {
  const ids = imageIds.join(',');
  const fieldsParam = options?.fields ? `&fields=${options.fields}` : '';
  return apiRequest<ImageStatsResource[]>(
    `/v1/analytics/images/${ids}?days=${days}&offset=${offset}${fieldsParam}`,
    {
      method: 'GET',
    }
  );
}

/**
 * Get image request flows for Sankey diagram
 */
export async function getImageFlows(
  days: number = 30,
  offset: number = 0,
  limit: number = PAGINATION.DEFAULT_LIMIT
): Promise<ImageFlowData[]> {
  return apiRequest<ImageFlowData[]>(
    `/v1/analytics/flows?days=${days}&offset=${offset}&limit=${limit}`,
    {
      method: 'GET',
    }
  );
}

/**
 * Get user's usage limit information
 * Returns current quota usage and plan tier
 */
export async function getUsageLimits(): Promise<UsageLimitInfo> {
  return apiRequest<UsageLimitInfo>(`/v1/analytics/usage-limits`, {
    method: 'GET',
  });
}

/**
 * Get top referrers' timeline (daily breakdown)
 * Returns daily request counts for the top N referrers, or just for one host if given
 */
export async function getReferrerTimeline(
  days: number = 30,
  offset: number = 0,
  top: number = 10,
  host?: string
): Promise<ReferrerTimelineData[]> {
  const params = new URLSearchParams({
    days: String(days),
    offset: String(offset),
    top: String(top),
  });
  if (host !== undefined) params.set('host', host);
  return apiRequest<ReferrerTimelineData[]>(`/v1/analytics/referrers/timeline?${params}`, {
    method: 'GET',
  });
}

/**
 * Get top countries' timeline (daily breakdown)
 * Returns daily request and bandwidth counts for the top N countries, or just for one if given
 */
export async function getCountryTimeline(
  days: number = 30,
  offset: number = 0,
  top: number = 10,
  country?: string
): Promise<CountryTimelineData[]> {
  const params = new URLSearchParams({
    days: String(days),
    offset: String(offset),
    top: String(top),
  });
  if (country !== undefined) params.set('country', country);
  return apiRequest<CountryTimelineData[]>(`/v1/analytics/countries/timeline?${params}`, {
    method: 'GET',
  });
}
