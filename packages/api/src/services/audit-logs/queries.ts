/**
 * Audit Log Query Operations
 * Functions for reading and listing audit log entries
 */

import { auditLogs, type AuditLog } from '@database';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { AuditAction, AuditResourceType, AuditStatus } from '@pixflare/config';
import { PAGINATION } from '@pixflare/config';
import type {
  AuditLogMetadata,
  AuditLogResource,
  AuditLogStats,
  ListAuditLogsParams,
  PaginatedResponse,
} from '@pixflare/shared/types';
import { generateAuditDescription } from './utils';
import { getDateDaysAgo } from '@/lib/analytics';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

/**
 * Convert database AuditLog to AuditLogResource for API response
 */
function auditLogToResource(log: AuditLog): AuditLogResource {
  let metadata: AuditLogMetadata | null = null;

  if (log.metadata) {
    try {
      metadata = JSON.parse(log.metadata);
    } catch {
      // Invalid JSON, ignore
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

  return {
    id: log.id,
    created_at: log.created_at,
    action: log.action,
    resource_type: log.resource_type,
    resource_id: log.resource_id,
    status: log.status,
    affected_count: log.affected_count,
    description,
  };
}

/**
 * List audit logs with pagination and filtering
 */
export async function listAuditLogs(
  db: Database,
  owner: string,
  params: ListAuditLogsParams
): Promise<PaginatedResponse<AuditLogResource>> {
  const limit = Math.min(params.limit || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const logger = createLogger({ operation: 'listAuditLogs', owner });

  logger.debug('Listing audit logs', { params });

  // Build conditions
  const conditions = [eq(auditLogs.owner, owner)];

  // Action filter
  if (params.action) {
    conditions.push(eq(auditLogs.action, params.action));
  }

  // Resource type filter
  if (params.resource_type) {
    conditions.push(eq(auditLogs.resource_type, params.resource_type));
  }

  // Status filter
  if (params.status) {
    conditions.push(eq(auditLogs.status, params.status));
  }

  // Date range filtering
  if (params.date_from) {
    conditions.push(sql`SUBSTR(${auditLogs.created_at}, 1, 10) >= ${params.date_from}`);
  }

  if (params.date_to) {
    conditions.push(sql`SUBSTR(${auditLogs.created_at}, 1, 10) <= ${params.date_to}`);
  }

  // Cursor pagination
  if (params.cursor) {
    const cursorLog = await db
      .select()
      .from(auditLogs)
      .where(and(eq(auditLogs.id, params.cursor), eq(auditLogs.owner, owner)))
      .limit(1);

    if (cursorLog.length > 0) {
      const cursorCreatedAt = cursorLog[0].created_at;
      conditions.push(
        sql`(${auditLogs.created_at} < ${cursorCreatedAt} OR (${auditLogs.created_at} = ${cursorCreatedAt} AND ${auditLogs.id} < ${params.cursor}))`
      );
    }
  }

  // Execute query
  const results = await db
    .select()
    .from(auditLogs)
    .where(and(...conditions))
    .orderBy(desc(auditLogs.created_at))
    .limit(limit + 1);

  const hasMore = results.length > limit;
  const logs = hasMore ? results.slice(0, limit) : results;

  // Convert to resources
  const resources = logs.map(auditLogToResource);

  return {
    data: resources,
    next_cursor: hasMore ? logs[logs.length - 1].id : null,
  };
}

/**
 * Get audit log activity timeline (daily breakdown by action)
 */
export async function getAuditLogTimeline(
  db: Database,
  owner: string,
  days: number = 30
): Promise<Array<{ date: string; action: string; count: number }>> {
  const dateStr = getDateDaysAgo(days);

  const results = await db
    .select({
      date: sql<string>`SUBSTR(${auditLogs.created_at}, 1, 10)`,
      action: auditLogs.action,
      count: sql<number>`COUNT(*)`,
    })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.owner, owner),
        sql`SUBSTR(${auditLogs.created_at}, 1, 10) >= ${dateStr}`
      )
    )
    .groupBy(sql`SUBSTR(${auditLogs.created_at}, 1, 10)`, auditLogs.action)
    .orderBy(sql`SUBSTR(${auditLogs.created_at}, 1, 10) ASC`);

  return results.map((r) => ({ date: r.date, action: r.action, count: r.count }));
}

/**
 * Get audit log statistics for a user
 */
export async function getAuditLogStats(
  db: Database,
  owner: string,
  days: number = 30
): Promise<AuditLogStats> {
  const logger = createLogger({ operation: 'getAuditLogStats', owner });

  const dateStr = getDateDaysAgo(days);

  logger.debug('Getting audit log stats', { days, dateThreshold: dateStr });

  // Get all stats in a single query using aggregation
  const stats = await db
    .select({
      total: sql<number>`COUNT(*)`,
      additions: sql<number>`SUM(CASE WHEN action = 'create' THEN 1 ELSE 0 END)`,
      updates: sql<number>`SUM(CASE WHEN action = 'update' THEN 1 ELSE 0 END)`,
      deletions: sql<number>`SUM(CASE WHEN action = 'delete' THEN 1 ELSE 0 END)`,
      restores: sql<number>`SUM(CASE WHEN action = 'restore' THEN 1 ELSE 0 END)`,
      failed: sql<number>`SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END)`,
    })
    .from(auditLogs)
    .where(
      and(eq(auditLogs.owner, owner), sql`SUBSTR(${auditLogs.created_at}, 1, 10) >= ${dateStr}`)
    );

  const result = stats[0];

  return {
    total_entries: result.total || 0,
    additions: result.additions || 0,
    updates: result.updates || 0,
    deletions: result.deletions || 0,
    restores: result.restores || 0,
    failed_operations: result.failed || 0,
  };
}
