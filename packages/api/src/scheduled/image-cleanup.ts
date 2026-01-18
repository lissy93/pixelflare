/**
 * Scheduled Image Cleanup
 * Permanently deletes soft-deleted images that are older than the retention period
 */

import { DELETION_RETENTION_DAYS } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { cleanupOldDeletedImages } from '@/services/images/cleanup';

export async function handleScheduledImageCleanup(env: Env): Promise<{ deletedCount: number }> {
  const db = getDb(env.DB);
  const retentionInMs = DELETION_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const deletedCount = await cleanupOldDeletedImages(db, env.R2_BUCKET, retentionInMs, env);

  return { deletedCount };
}
