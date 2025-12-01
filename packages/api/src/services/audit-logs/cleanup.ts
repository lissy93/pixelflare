/**
 * Audit Log Cleanup
 * Functions for removing old audit log entries
 */

import { auditLogs } from '@database';
import { sql } from 'drizzle-orm';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

/**
 * Clean up old audit log entries
 * Deletes entries older than the retention period
 *
 * @param db - Database instance
 * @param retentionDays - Number of days to retain audit logs
 * @returns Number of deleted entries
 */
export async function cleanupOldAuditLogs(
  db: Database,
  retentionDays: number
): Promise<number> {
  const logger = createLogger({ operation: 'cleanupOldAuditLogs' });

  logger.info('Starting audit log cleanup', { retentionDays });

  try {
    // Calculate cutoff date
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    const cutoffIso = cutoffDate.toISOString();

    logger.debug('Cleanup cutoff date', { cutoffIso });

    // First, count how many entries will be deleted
    const toDelete = await db
      .select()
      .from(auditLogs)
      .where(sql`${auditLogs.created_at} < ${cutoffIso}`);

    const deletedCount = toDelete.length;

    // Delete old entries
    if (deletedCount > 0) {
      await db
        .delete(auditLogs)
        .where(sql`${auditLogs.created_at} < ${cutoffIso}`)
        .run();
    }

    logger.info('Audit log cleanup completed', { deletedCount, retentionDays });

    return deletedCount;
  } catch (error) {
    logger.error('Audit log cleanup failed', error);
    throw error;
  }
}
