/**
 * Audit Logs API
 *
 * Operations for querying audit log entries
 */

import type {
  AuditLogResource,
  AuditLogStats,
  AuditLogTimelineEntry,
  PaginatedResponse,
  ListAuditLogsParams,
} from '$shared/types';
import { apiRequest } from '../request';

/**
 * List audit logs with pagination and filtering
 */
export async function listAuditLogs(
  params?: ListAuditLogsParams,
  fetch?: typeof globalThis.fetch
): Promise<PaginatedResponse<AuditLogResource>> {
  const queryParams = new URLSearchParams();

  if (params?.limit) queryParams.set('limit', params.limit.toString());
  if (params?.cursor) queryParams.set('cursor', params.cursor);
  if (params?.action) queryParams.set('action', params.action);
  if (params?.resource_type) queryParams.set('resource_type', params.resource_type);
  if (params?.status) queryParams.set('status', params.status);
  if (params?.date_from) queryParams.set('date_from', params.date_from);
  if (params?.date_to) queryParams.set('date_to', params.date_to);

  const queryString = queryParams.toString();
  const endpoint = `/v1/audit-logs${queryString ? `?${queryString}` : ''}`;

  return apiRequest(endpoint, {
    errorContext: 'List audit logs',
    fetch,
  });
}

/**
 * Get audit log statistics
 */
export async function getAuditLogStats(
  days: number = 30,
  fetch?: typeof globalThis.fetch
): Promise<AuditLogStats> {
  return apiRequest(`/v1/audit-logs/stats?days=${days}`, {
    errorContext: 'Get audit log stats',
    fetch,
  });
}

/**
 * Get audit log activity timeline (daily breakdown by action type)
 */
export async function getAuditLogTimeline(
  days: number = 30,
  fetch?: typeof globalThis.fetch
): Promise<AuditLogTimelineEntry[]> {
  return apiRequest(`/v1/audit-logs/timeline?days=${days}`, {
    errorContext: 'Get audit log timeline',
    fetch,
  });
}

/**
 * Check if audit logging is enabled
 */
export async function checkAuditLogStatus(
  fetch?: typeof globalThis.fetch
): Promise<{ enabled: boolean }> {
  return apiRequest('/v1/audit-logs/status', {
    errorContext: 'Check audit log status',
    fetch,
  });
}

/**
 * Download audit logs as CSV
 * Returns a Blob that can be saved as a file
 */
export async function downloadAuditLogCsv(
  params?: Omit<ListAuditLogsParams, 'limit' | 'cursor'>,
  fetch?: typeof globalThis.fetch
): Promise<Blob> {
  const queryParams = new URLSearchParams();

  if (params?.action) queryParams.set('action', params.action);
  if (params?.resource_type) queryParams.set('resource_type', params.resource_type);
  if (params?.status) queryParams.set('status', params.status);
  if (params?.date_from) queryParams.set('date_from', params.date_from);
  if (params?.date_to) queryParams.set('date_to', params.date_to);

  const queryString = queryParams.toString();
  const endpoint = `/v1/audit-logs/export${queryString ? `?${queryString}` : ''}`;

  // Make a raw fetch for blob response
  const API_BASE_URL = '/api'; // from config
  const finalFetch = fetch || globalThis.fetch;

  const res = await finalFetch(`${API_BASE_URL}${endpoint}`, {
    credentials: 'include',
  });

  if (!res.ok) {
    throw new Error(`Failed to download CSV: ${res.statusText}`);
  }

  return await res.blob();
}
