/**
 * Pixelflare CDN - Backup Queue Consumer
 *
 * Processes S3 backup sync jobs from the queue with exponential backoff retry
 */

import { users } from '@database';
import { eq } from 'drizzle-orm';
import type { Env, BackupQueueMessage } from '@pixflare/shared/types';
import { getDb, type Database } from '@/lib/db';
import { canAccessPremiumFeature } from '@/lib/feature-access';
import { logger } from '@/lib/logger';
import { syncImageToS3 } from '@/services/s3-backup';

const MAX_RETRIES = 3;
const RETRY_DELAYS = [60, 300, 900]; // 1min, 5min, 15min in seconds

/**
 * Queue message handler for backup sync
 */
export async function handleBackupQueue(
  batch: MessageBatch<BackupQueueMessage>,
  env: Env
): Promise<void> {
  const db = getDb(env.DB);

  for (const message of batch.messages) {
    try {
      await processBackupSync(message.body, env, db);
      message.ack();
    } catch (error) {
      const retryCount = message.body.retry_count || 0;

      if (retryCount >= MAX_RETRIES) {
        logger.error('Backup sync failed after max retries', error, {
          messageId: message.id,
          imageId: message.body.image_id,
          retries: retryCount,
        });
        message.ack(); // Acknowledge to remove from queue
      } else {
        // eslint-disable-next-line security/detect-object-injection
        const delaySeconds = RETRY_DELAYS[retryCount] || RETRY_DELAYS[RETRY_DELAYS.length - 1];
        logger.warn('Backup sync failed, scheduling retry', {
          messageId: message.id,
          imageId: message.body.image_id,
          retryCount: retryCount + 1,
          delaySeconds,
        });

        // Retry with updated retry count and delay
        message.retry({ delaySeconds });
      }
    }
  }
}

/**
 * Process a single backup sync job
 */
async function processBackupSync(
  message: BackupQueueMessage,
  env: Env,
  db: Database
): Promise<void> {
  const { image_id, owner } = message;

  logger.info('Processing backup sync', { imageId: image_id, owner });

  // Check if user has access to S3 backups (premium feature)
  const user = await db
    .select({ plan_tier: users.plan_tier })
    .from(users)
    .where(eq(users.owner, owner))
    .get();

  if (!user || !canAccessPremiumFeature(user.plan_tier, env)) {
    logger.warn('Skipping backup sync for user without premium access', {
      imageId: image_id,
      owner,
      planTier: user?.plan_tier,
    });
    return; // Skip processing without error
  }

  await syncImageToS3(db, env, image_id, owner);

  logger.info('Successfully synced image to S3', { imageId: image_id, owner });
}
