/**
 * Pixelflare CDN - Image Cleanup Operations
 *
 * Functions for permanent deletion and cleanup
 */

import type { R2Bucket } from '@cloudflare/workers-types';
import { images, imageTags, imageAliases, favourites } from '@database';
import { eq, and, sql } from 'drizzle-orm';
import type { VariantPreset, Env } from '@pixflare/shared/types';
import { buildR2Key, buildR2VariantKey } from '@pixflare/shared/urls';
import { parseJsonSafe } from '@pixflare/shared/utils';
import { getImageById } from './queries';
import { invalidateImageCache } from '@/lib/cache';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';
import { triggerWebhooks } from '@/services/webhooks';

/**
 * Permanently delete an image (hard delete)
 * Removes the R2 file and database records
 * Requires image to of already been soft-deleted / or past expiration
 */
export async function hardDeleteImage(
  db: Database,
  r2Bucket: R2Bucket,
  owner: string,
  imageId: string,
  env: Env,
  cdnHost?: string,
  zoneId?: string,
  apiToken?: string,
  requireSoftDeleted = true
): Promise<boolean> {
  // Get the image data first and verify ownership
  const imageData = await getImageById(db, imageId);

  if (!imageData) {
    return false;
  }

  // Security: Verify owner before deletion
  if (imageData.owner !== owner) {
    const logger = createLogger({ operation: 'hardDeleteImage' });
    logger.error('Owner mismatch during hard delete', undefined, {
      imageId,
      requestedBy: owner,
      actualOwner: imageData.owner,
    });
    return false;
  }

  // CRITICAL SECURITY: Only allow hard delete if image is already soft-deleted or past expiration
  if (requireSoftDeleted) {
    const isSoftDeleted = imageData.deleted_at !== null;
    const isExpired =
      imageData.expiration_date !== null && new Date(imageData.expiration_date) <= new Date();

    if (!isSoftDeleted && !isExpired) {
      const logger = createLogger({ operation: 'hardDeleteImage' });
      logger.error('Attempted hard delete of active, non-expired image', undefined, {
        imageId,
        owner,
        deleted_at: imageData.deleted_at,
        expiration_date: imageData.expiration_date,
      });
      return false;
    }
  }

  // Delete from R2 storage
  const r2Key = buildR2Key(imageData.owner, imageData.album_slug, imageData.filename);

  try {
    await r2Bucket.delete(r2Key);

    // Also delete all variants if they exist
    const variantsReady = parseJsonSafe<VariantPreset[]>(imageData.variants_ready, []);
    for (const variant of variantsReady) {
      const variantKey = buildR2VariantKey(
        imageData.owner,
        imageData.album_slug,
        imageData.filename,
        variant
      );
      await r2Bucket.delete(variantKey);
    }
  } catch (error) {
    const logger = createLogger({ operation: 'hardDeleteImage' });
    logger.error('Failed to delete R2 object', error, { imageId, owner: imageData.owner });
    // Continue with database deletion even if R2 deletion fails
  }

  // Delete tag associations
  await db.delete(imageTags).where(eq(imageTags.image_id, imageId));

  // Delete favourites
  await db.delete(favourites).where(eq(favourites.image_id, imageId));

  // Delete image aliases
  await db.delete(imageAliases).where(eq(imageAliases.image_id, imageId));

  // Invalidate cache (fire and forget)
  if (cdnHost && zoneId && apiToken) {
    invalidateImageCache(
      zoneId,
      apiToken,
      cdnHost,
      imageData.owner,
      imageData.album_slug,
      imageData.filename,
      imageData.variants_ready,
      imageData.id
    ).catch(() => {
      /* Cache invalidation is best-effort */
    });
  }

  // Finally, delete the image record itself
  await db.delete(images).where(eq(images.id, imageId));

  // Trigger webhooks (awaited to ensure execution before response)
  await triggerWebhooks(db, env, owner, 'image.permanently_deleted', { image_id: imageId });

  return true;
}

/**
 * Find and permanently delete images that have been soft-deleted for more than the specified duration
 * Returns the number of images deleted
 */
export async function cleanupOldDeletedImages(
  db: Database,
  r2Bucket: R2Bucket,
  maxAgeMs: number,
  env: Env
): Promise<number> {
  const cutoffTime = new Date(Date.now() - maxAgeMs).toISOString();

  // Find all images where deleted_at is older than the cutoff time
  const oldDeletedImages = await db
    .select()
    .from(images)
    .where(and(sql`${images.deleted_at} IS NOT NULL`, sql`${images.deleted_at} < ${cutoffTime}`));

  const logger = createLogger({ operation: 'cleanupOldDeletedImages' });
  logger.info('Found old deleted images to cleanup', {
    count: oldDeletedImages.length,
    cutoffTime,
  });

  let deletedCount = 0;

  for (const image of oldDeletedImages) {
    try {
      const success = await hardDeleteImage(
        db,
        r2Bucket,
        image.owner,
        image.id,
        env,
        undefined,
        undefined,
        undefined,
        false
      );
      if (success) {
        deletedCount++;
        logger.info('Permanently deleted image', { imageId: image.id, filename: image.filename });
      }
    } catch (error) {
      logger.error('Failed to hard delete image', error, {
        imageId: image.id,
        filename: image.filename,
      });
      // Continue with other images even if one fails
    }
  }

  return deletedCount;
}
