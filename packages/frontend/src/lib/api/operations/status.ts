/**
 * Status API
 *
 * System status and health endpoints
 */

import type { StatusResponse, DetailedStatusResponse } from '$shared/types';
import { apiRequest } from '../request';

/**
 * Get public system status
 * No authentication required
 */
export async function getSystemStatus(fetch?: typeof globalThis.fetch): Promise<StatusResponse> {
  return apiRequest<StatusResponse>('/v1/status', {
    method: 'GET',
    errorContext: 'Get system status',
    fetch,
  });
}

/**
 * Get detailed system status (authenticated)
 * Requires authentication
 */
export async function getDetailedSystemStatus(
  fetch?: typeof globalThis.fetch
): Promise<DetailedStatusResponse> {
  return apiRequest<DetailedStatusResponse>('/v1/status/detailed', {
    method: 'GET',
    errorContext: 'Get detailed system status',
    fetch,
  });
}
