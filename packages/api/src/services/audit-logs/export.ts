/**
 * Audit Log Export
 * Functions for exporting audit logs to CSV
 */

import { auditLogs, type AuditLog } from '@database';
import { and, eq, sql } from 'drizzle-orm';
import type {
  AuditAction,
  AuditResourceType,
  AuditStatus,
} from '@pixflare/config';
import type { ListAuditLogsParams } from '@pixflare/shared/types';
import { generateAuditDescription } from './utils';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

/**
 * Escape a CSV field value
 * Handles quotes, commas, and newlines per RFC 4180
 */
function escapeCsvField(value: string | number | null): string {
  if (value === null || value === undefined) {
    return '';
  }

  const str = String(value);

  // If contains comma, quote, or newline, wrap in quotes and escape internal quotes
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Convert audit log to CSV row
 */
function auditLogToCsvRow(log: AuditLog): string {
  let metadata = null;
  if (log.metadata) {
    try {
      metadata = JSON.parse(log.metadata);
    } catch {
      // Invalid JSON
    }
  }

  const description = generateAuditDescription({
    action: log.action as AuditAction,
    resourceType: log.resource_type as AuditResourceType,
    resourceId: log.resource_id,
    affectedCount: log.affected_count,
    metadata,
    status: log.status as AuditStatus,
  });

  const fields = [
    log.created_at,
    log.action,
    log.resource_type,
    log.resource_id,
    log.status,
    log.affected_count,
    description,
  ];

  return fields.map(escapeCsvField).join(',');
}

/**
 * Export audit logs to CSV format
 * Returns CSV string with BOM for Excel compatibility
 */
export async function exportAuditLogsToCsv(
  db: Database,
  owner: string,
  params: ListAuditLogsParams
): Promise<string> {
  const logger = createLogger({ operation: 'exportAuditLogsToCsv', owner });

  logger.debug('Exporting audit logs to CSV', { params });

  // Build conditions (same as listAuditLogs)
  const conditions = [eq(auditLogs.owner, owner)];

  if (params.action) {
    conditions.push(eq(auditLogs.action, params.action));
  }

  if (params.resource_type) {
    conditions.push(eq(auditLogs.resource_type, params.resource_type));
  }

  if (params.status) {
    conditions.push(eq(auditLogs.status, params.status));
  }

  if (params.date_from) {
    conditions.push(sql`SUBSTR(${auditLogs.created_at}, 1, 10) >= ${params.date_from}`);
  }

  if (params.date_to) {
    conditions.push(sql`SUBSTR(${auditLogs.created_at}, 1, 10) <= ${params.date_to}`);
  }

  // Fetch all matching logs (no pagination for export)
  // Limit to reasonable size to prevent memory issues
  const MAX_EXPORT_SIZE = 10000;

  const results = await db
    .select()
    .from(auditLogs)
    .where(and(...conditions))
    .orderBy(sql`${auditLogs.created_at} DESC`)
    .limit(MAX_EXPORT_SIZE);

  logger.info('Exporting audit logs', { count: results.length });

  // Build CSV
  const header =
    'Timestamp,Action,Resource Type,Resource ID,Status,Affected Count,Description';
  const rows = results.map(auditLogToCsvRow);

  // Add UTF-8 BOM for Excel compatibility
  const BOM = '\uFEFF';
  const csv = BOM + [header, ...rows].join('\n');

  return csv;
}
