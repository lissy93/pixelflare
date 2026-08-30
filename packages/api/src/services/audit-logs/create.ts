/**
 * Audit Log Creation
 * Non-blocking functions for creating audit log entries
 */

import { auditLogs } from '@database';
import type { AuditAction, AuditResourceType, AuditStatus } from '@pixflare/config';
import type { AuditLogMetadata } from '@pixflare/shared/types';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';
import { truncateMetadata } from './utils';

interface LogAuditEntryParams {
  owner: string;
  action: AuditAction;
  resourceType: AuditResourceType;
  resourceId?: string | null;
  status: AuditStatus;
  affectedCount?: number;
  metadata?: AuditLogMetadata | null;
}

/**
 * Log an audit entry
 * This function is designed to be non-blocking and fail gracefully
 *
 * Usage:
 * ```typescript
 * // Fire-and-forget pattern
 * logAuditEntry(db, {
 *   owner,
 *   action: 'create',
 *   resourceType: 'image',
 *   resourceId: imageId,
 *   status: 'success',
 * }).catch(error => logger.warn('Failed to log audit', { error }));
 * ```
 */
export async function logAuditEntry(db: Database, params: LogAuditEntryParams): Promise<void> {
  const logger = createLogger({ operation: 'logAuditEntry', owner: params.owner });

  try {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const metadataJson = truncateMetadata(params.metadata || null);

    // Use INSERT OR IGNORE to prevent duplicate audit logs
    // Duplicates can occur if the middleware fires multiple times or requests are retried
    await db
      .insert(auditLogs)
      .values({
        id,
        owner: params.owner,
        created_at: createdAt,
        action: params.action,
        resource_type: params.resourceType,
        resource_id: params.resourceId || null,
        status: params.status,
        affected_count: params.affectedCount || 1,
        metadata: metadataJson,
      })
      .onConflictDoNothing()
      .run();

    logger.debug('Audit entry logged', {
      action: params.action,
      resourceType: params.resourceType,
      status: params.status,
    });
  } catch (error) {
    // Log but don't throw - audit logging should never break the main flow
    logger.warn('Failed to log audit entry', { error, params });
  }
}

/**
 * Batch log multiple audit entries
 * Useful for bulk operations that need multiple granular entries
 */
export async function logAuditEntries(
  db: Database,
  owner: string,
  entries: Array<Omit<LogAuditEntryParams, 'owner'>>
): Promise<void> {
  const logger = createLogger({ operation: 'logAuditEntries', owner });

  try {
    const createdAt = new Date().toISOString();
    const values = entries.map((entry) => ({
      id: crypto.randomUUID(),
      owner,
      created_at: createdAt,
      action: entry.action,
      resource_type: entry.resourceType,
      resource_id: entry.resourceId || null,
      status: entry.status,
      affected_count: entry.affectedCount || 1,
      metadata: truncateMetadata(entry.metadata || null),
    }));

    // Use INSERT OR IGNORE to prevent duplicate audit logs
    await db.insert(auditLogs).values(values).onConflictDoNothing().run();

    logger.debug('Batch audit entries logged', { count: entries.length });
  } catch (error) {
    logger.warn('Failed to log batch audit entries', { error, count: entries.length });
  }
}
