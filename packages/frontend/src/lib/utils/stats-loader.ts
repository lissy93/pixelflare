/**
 * Shared utilities for loading stats data across all stats pages
 */

import type { UsageStatsResource } from '@pixflare/shared/types';
import { getUserUsageStats, getImageFlows, getImage, type ImageFlowData } from '$lib/api/client';
import { requestManager } from '$lib/utils/request-utils';
import { handleError } from '$lib/utils/errors';
import { PAGINATION } from '@pixflare/config';

export interface StatsState {
  stats: UsageStatsResource | null;
  previousStats: UsageStatsResource | null;
  flowsData: ImageFlowData[] | null;
  loading: boolean;
  loadError: boolean;
  flowsLoading: boolean;
  cdnHost: string;
}

/**
 * Load main usage stats for the given period (with previous period for comparison)
 */
export async function loadUsageStats(selectedPeriod: number): Promise<{
  currentStats: UsageStatsResource | null;
  prevStats: UsageStatsResource | null;
  error: boolean;
}> {
  try {
    const [currentStats, prevStats] = await Promise.all([
      requestManager.request(`usage-stats-${selectedPeriod}-0`, () =>
        getUserUsageStats(selectedPeriod, 0)
      ),
      // Previous period only feeds the trend percentages, so skip the breakdowns
      requestManager
        .request(`usage-stats-${selectedPeriod}-${selectedPeriod}-totals`, () =>
          getUserUsageStats(selectedPeriod, selectedPeriod, [])
        )
        .catch((err) => {
          handleError(err, { operation: 'Load previous period stats' });
          return null;
        }),
    ]);
    return { currentStats, prevStats, error: false };
  } catch (err) {
    handleError(err, { operation: 'Load usage stats' });
    return { currentStats: null, prevStats: null, error: true };
  }
}

/**
 * Load usage stats for current period only, with optional section filtering.
 * Use instead of loadUsageStats when previous period comparison is not needed.
 */
export async function loadCurrentUsageStats(
  selectedPeriod: number,
  include?: string[]
): Promise<{
  currentStats: UsageStatsResource | null;
  error: boolean;
}> {
  try {
    const cacheKey = `usage-stats-${selectedPeriod}-0-${include?.join(',') ?? 'all'}`;
    const currentStats = await requestManager.request(cacheKey, () =>
      getUserUsageStats(selectedPeriod, 0, include)
    );
    return { currentStats, error: false };
  } catch (err) {
    handleError(err, { operation: 'Load usage stats' });
    return { currentStats: null, error: true };
  }
}

/* Stats page for one country, opening at the period being looked at */
export function countryStatsHref(code: string, days: number): string {
  return `/app/stats/countries/${encodeURIComponent(code)}?days=${days}`;
}

/* Stats page for one referrer host, as grouped by getReferrerHost, opening at the same period */
export function hostStatsHref(host: string, days: number): string {
  return `/app/stats/referrers/${encodeURIComponent(host)}?days=${days}`;
}

/**
 * Load image flow data for the given period
 */
export async function loadImageFlows(selectedPeriod: number): Promise<{
  flows: ImageFlowData[] | null;
  cdnHost: string;
}> {
  try {
    const flows = await requestManager.request(
      `image-flows-${selectedPeriod}-0-${PAGINATION.MAX_LIMIT}`,
      () => getImageFlows(selectedPeriod, 0, PAGINATION.MAX_LIMIT)
    );

    // Extract CDN host from first flow if available (non-blocking)
    let cdnHost = import.meta.env.VITE_CDN_PUBLIC_HOST;
    if (flows?.[0]) {
      getImage(flows[0].image_id)
        .then((img) => {
          if (img?.urls?.default) cdnHost = new URL(img.urls.default).host;
        })
        .catch((err) => handleError(err, { operation: 'Extract CDN host from image' }));
    }

    return { flows, cdnHost };
  } catch (err) {
    handleError(err, { operation: 'Load image flows' });
    return { flows: null, cdnHost: import.meta.env.VITE_CDN_PUBLIC_HOST };
  }
}

/**
 * Transform image flow data into table format
 */
export function transformImageFlowToTableData(flowsData: ImageFlowData[] | null) {
  if (!flowsData || flowsData.length === 0) return [];

  const imageMap = new Map<
    string,
    {
      imageId: string;
      owner: string;
      album: string;
      filename: string;
      tags: string[];
      totalRequests: number;
      totalBandwidth: number;
      variantBreakdown: Record<string, number>;
      countryBreakdown: Record<string, number>;
    }
  >();

  for (const row of flowsData) {
    const existing = imageMap.get(row.image_id);
    const variant = row.variant || 'original';

    if (existing) {
      existing.totalRequests += row.requests;
      existing.variantBreakdown[variant] = (existing.variantBreakdown[variant] || 0) + row.requests;
    } else {
      imageMap.set(row.image_id, {
        imageId: row.image_id,
        owner: row.owner,
        album: row.album_slug,
        filename: row.filename,
        tags: [],
        totalRequests: row.requests,
        totalBandwidth: 0,
        variantBreakdown: { [variant]: row.requests },
        countryBreakdown: {},
      });
    }
  }

  return Array.from(imageMap.values())
    .sort((a, b) => b.totalRequests - a.totalRequests)
    .map((row) => ({
      ...row,
      requestsByDay: [] as Array<{ date: string; value: number }>,
    }));
}
