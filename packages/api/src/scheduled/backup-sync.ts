/**
 * Pixelflare CDN - Scheduled Backup Sync
 *
 * Nightly cron job to sync pending images to S3
 */

import { images, userBackupConfigs, users } from '@database';
import { eq, and, sql } from 'drizzle-orm';
import type { Env, BackupQueueMessage } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { canAccessPremiumFeature } from '@/lib/feature-access';
import { logger } from '@/lib/logger';

const MAX_IMAGES_PER_USER = 100;

/**
 * Scheduled handler for nightly backup sync
 * Queues pending images for users with enabled backup configs
 */
export async function handleScheduledBackupSync(env: Env): Promise<{
  usersProcessed: number;
  imagesQueued: number;
}> {
  if (!env.BACKUP_QUEUE) {
    logger.warn('Backup queue not configured, skipping scheduled sync');
    return { usersProcessed: 0, imagesQueued: 0 };
  }

  const db = getDb(env.DB);

  // Get all users with enabled backup configs (including plan tier for access control)
  const enabledConfigs = await db
    .select({
      owner: userBackupConfigs.owner,
      plan_tier: users.plan_tier,
    })
    .from(userBackupConfigs)
    .innerJoin(users, eq(userBackupConfigs.owner, users.owner))
    .where(eq(userBackupConfigs.enabled, 1))
    .all();

  if (enabledConfigs.length === 0) {
    logger.info('No users with enabled backup configs');
    return { usersProcessed: 0, imagesQueued: 0 };
  }

  // Filter out free users when billing is enabled
  const allowedConfigs = enabledConfigs.filter((config) =>
    canAccessPremiumFeature(config.plan_tier, env)
  );

  if (allowedConfigs.length === 0) {
    logger.info('No users with premium access to backup feature');
    return { usersProcessed: 0, imagesQueued: 0 };
  }

  let totalQueued = 0;

  for (const config of allowedConfigs) {
    try {
      // Get pending images for this user
      const pendingImages = await db
        .select({ id: images.id })
        .from(images)
        .where(
          and(
            eq(images.owner, config.owner),
            eq(images.uploaded, 1),
            eq(images.backup_status, 'pending'),
            sql`${images.deleted_at} IS NULL`
          )
        )
        .limit(MAX_IMAGES_PER_USER)
        .all();

      if (pendingImages.length === 0) {
        continue;
      }

      // Queue images for backup
      const messages: BackupQueueMessage[] = pendingImages.map((img) => ({
        image_id: img.id,
        owner: config.owner,
      }));

      await env.BACKUP_QUEUE.sendBatch(messages.map((msg) => ({ body: msg })));

      totalQueued += messages.length;

      // Update last sync time
      await db
        .update(userBackupConfigs)
        .set({ last_sync_at: new Date().toISOString() })
        .where(eq(userBackupConfigs.owner, config.owner));

      logger.info('Queued backup sync for user', {
        owner: config.owner,
        queued: messages.length,
      });
    } catch (error) {
      logger.error('Failed to queue backup sync for user', error, {
        owner: config.owner,
      });
    }
  }

  return {
    usersProcessed: allowedConfigs.length,
    imagesQueued: totalQueued,
  };
}
