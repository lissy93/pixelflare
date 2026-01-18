/**
 * Webhook Cleanup Service
 * Periodic cleanup of old webhook delivery records
 */

import { webhookDeliveries } from '@database';
import { lt, sql } from 'drizzle-orm';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

const logger = createLogger();

// Cleanup configuration
export const CLEANUP_CONFIG = {
  // Keep delivery records for 30 days
  RETENTION_DAYS: 30,
  // Process in batches to avoid long transactions
  BATCH_SIZE: 1000,
} as const;

/**
 * Delete old webhook delivery records
 * Call this from a scheduled worker (cron trigger)
 */
export async function cleanupOldDeliveries(db: Database): Promise<number> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - CLEANUP_CONFIG.RETENTION_DAYS);
  const cutoffISO = cutoffDate.toISOString();

  logger.info('Starting webhook delivery cleanup', { cutoff_date: cutoffISO });

  let totalDeleted = 0;
  let batch = 0;

  try {
    // Delete in batches to avoid locking the table for too long
    while (true) {
      const deleted = await db
        .delete(webhookDeliveries)
        .where(lt(webhookDeliveries.delivered_at, cutoffISO))
        .returning({ id: webhookDeliveries.id });

      const deletedCount = deleted.length;
      totalDeleted += deletedCount;
      batch++;

      logger.debug('Deleted batch', { batch, count: deletedCount });

      // If we deleted fewer records than batch size, we're done
      if (deletedCount < CLEANUP_CONFIG.BATCH_SIZE) {
        break;
      }

      // Small delay between batches to reduce load
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    logger.info('Webhook delivery cleanup completed', {
      total_deleted: totalDeleted,
      batches: batch,
    });

    return totalDeleted;
  } catch (error) {
    logger.error('Webhook delivery cleanup failed', error as Error);
    throw error;
  }
}

/**
 * Get cleanup statistics (how many records would be deleted)
 */
export async function getCleanupStats(db: Database): Promise<{
  total_records: number;
  old_records: number;
  retention_days: number;
}> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - CLEANUP_CONFIG.RETENTION_DAYS);
  const cutoffISO = cutoffDate.toISOString();

  const [totalResult, oldResult] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(webhookDeliveries),
    db
      .select({ count: sql<number>`count(*)` })
      .from(webhookDeliveries)
      .where(lt(webhookDeliveries.delivered_at, cutoffISO)),
  ]);

  return {
    total_records: totalResult[0]?.count || 0,
    old_records: oldResult[0]?.count || 0,
    retention_days: CLEANUP_CONFIG.RETENTION_DAYS,
  };
}
