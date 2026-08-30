/**
 * Pixelflare CDN - User Deletion Service
 *
 * Handles bulk image deletion and account deletion operations
 */

import type { R2Bucket } from '@cloudflare/workers-types';
import {
  users,
  images,
  albums,
  tags,
  apiKeys,
  userBackupConfigs,
  userSettings,
  customDomains,
  webhooks,
  webhookDeliveries,
  auditLogs,
  cryptoEvents,
  authjsUsers,
  authjsAccounts,
  authjsSessions,
} from '@database';
import { eq } from 'drizzle-orm';
import { BILLING } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import type { Database } from '@/lib/db';
import { ValidationError, NotFoundError } from '@/lib/errors';
import { createLogger } from '@/lib/logger';
import { deleteImage } from '@/services/images';
import { getImageById } from '@/services/images/queries';

const logger = createLogger({ service: 'user-deletion' });

/**
 * Bulk soft-delete images (move to recycle bin)
 */
export async function bulkDeleteImages(
  db: Database,
  _r2Bucket: R2Bucket,
  owner: string,
  imageIds: string[],
  env: Env,
  cdnHost?: string,
  zoneId?: string,
  apiToken?: string
): Promise<{ deleted: number; failed: string[] }> {
  if (!imageIds || imageIds.length === 0) {
    throw new ValidationError('No image IDs provided');
  }

  if (imageIds.length > 100) {
    throw new ValidationError('Cannot delete more than 100 images at once');
  }

  const deleted: string[] = [];
  const failed: string[] = [];

  // Delete each image individually to ensure proper authorization
  for (const imageId of imageIds) {
    try {
      // Verify ownership
      const image = await getImageById(db, imageId);
      if (!image) {
        failed.push(imageId);
        continue;
      }

      if (image.owner !== owner) {
        logger.warn('Attempted to delete image not owned by user', { imageId, owner });
        failed.push(imageId);
        continue;
      }

      // Soft delete the image
      await deleteImage(db, owner, imageId, cdnHost || '', env, zoneId, apiToken);
      deleted.push(imageId);
    } catch (error) {
      logger.error('Failed to delete image in bulk operation', error, { imageId, owner });
      failed.push(imageId);
    }
  }

  logger.info('Bulk image deletion completed', {
    owner,
    requested: imageIds.length,
    deleted: deleted.length,
    failed: failed.length,
  });

  return {
    deleted: deleted.length,
    failed,
  };
}

/**
 * Delete user account and all associated data
 * This is a permanent operation that cannot be undone
 */
export async function deleteUserAccount(
  db: Database,
  _r2Bucket: R2Bucket,
  owner: string,
  env: Env,
  cdnHost?: string,
  zoneId?: string,
  apiToken?: string
): Promise<void> {
  const userData = await db.select().from(users).where(eq(users.owner, owner)).get();
  if (!userData) {
    throw new NotFoundError('User not found');
  }

  const deletionStats = {
    images: 0,
    webhooks: 0,
    apiKeys: 0,
    customDomains: 0,
    failed: [] as string[],
  };

  try {
    const userImages = await db.select().from(images).where(eq(images.owner, owner)).all();
    for (const image of userImages) {
      try {
        if (!image.deleted_at) {
          await deleteImage(db, owner, image.id, cdnHost || '', env, zoneId, apiToken);
          deletionStats.images++;
        }
      } catch (error) {
        logger.error('Failed to soft-delete image', error, { imageId: image.id, owner });
        deletionStats.failed.push(`image:${image.id}`);
      }
    }

    const userWebhooks = await db.select().from(webhooks).where(eq(webhooks.owner, owner)).all();
    for (const webhook of userWebhooks) {
      await db.delete(webhookDeliveries).where(eq(webhookDeliveries.webhook_id, webhook.id));
    }
    await db.delete(webhooks).where(eq(webhooks.owner, owner));
    deletionStats.webhooks = userWebhooks.length;

    await db.delete(apiKeys).where(eq(apiKeys.owner, owner));
    await db.delete(customDomains).where(eq(customDomains.owner, owner));
    await db.delete(userBackupConfigs).where(eq(userBackupConfigs.owner, owner));
    await db.delete(userSettings).where(eq(userSettings.owner, owner));
    await db.delete(albums).where(eq(albums.owner, owner));
    await db.delete(tags).where(eq(tags.owner, owner));
    await db.delete(cryptoEvents).where(eq(cryptoEvents.owner, owner));
    await db.delete(auditLogs).where(eq(auditLogs.owner, owner));

    if (userData.stripe_subscription_id && env.STRIPE_ENABLED === 'true' && env.STRIPE_SECRET_KEY) {
      try {
        const stripe = (await import('stripe')).default;
        const stripeClient = new stripe(env.STRIPE_SECRET_KEY, {
          apiVersion: BILLING.STRIPE.API_VERSION,
        });
        await stripeClient.subscriptions.cancel(userData.stripe_subscription_id);
      } catch (error) {
        logger.error('Stripe cancellation failed', error, { owner });
        deletionStats.failed.push('stripe');
      }
    }

    if (userData.authjs_user_id) {
      await db.delete(authjsSessions).where(eq(authjsSessions.userId, userData.authjs_user_id));
      await db.delete(authjsAccounts).where(eq(authjsAccounts.userId, userData.authjs_user_id));
      await db.delete(authjsUsers).where(eq(authjsUsers.id, userData.authjs_user_id));
    }

    await db.delete(users).where(eq(users.owner, owner));

    logger.info('Account deletion completed', { owner, ...deletionStats });
  } catch (error) {
    logger.error('Account deletion failed', error, { owner, ...deletionStats });
    throw error;
  }
}
