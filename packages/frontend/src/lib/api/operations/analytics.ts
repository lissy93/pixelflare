/**
 * Analytics API Operations
 *
 * GET /v1/analytics/usage?days=30&offset=0 - Get user's overall usage stats
 * GET /v1/analytics/images/:id?days=30&offset=0 - Get per-image consumption stats
 */

import type { UsageStatsResource, ImageStatsResource } from '@pixflare/shared/types';
import { apiRequest } from '../request';

/**
 * Get user's overall usage statistics
 */
export async function getUserUsageStats(days: number = 30, offset: number = 0): Promise<UsageStatsResource> {
  return apiRequest<UsageStatsResource>(`/v1/analytics/usage?days=${days}&offset=${offset}`, {
    method: 'GET',
  });
}

/**
 * Get per-image consumption statistics
 */
export async function getImageStats(imageId: string, days: number = 30, offset: number = 0): Promise<ImageStatsResource> {
  return apiRequest<ImageStatsResource>(`/v1/analytics/images/${imageId}?days=${days}&offset=${offset}`, {
    method: 'GET',
  });
}
