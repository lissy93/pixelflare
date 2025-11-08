/**
 * Health API
 *
 * Health check endpoints
 */

import type { HealthResponse } from '$shared/types';
import { apiRequest } from '../request';

export async function checkHealth(fetch?: typeof globalThis.fetch): Promise<HealthResponse> {
  return apiRequest('/v1/health', { errorContext: 'Health check', fetch });
}
