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
import { invalidateImageCache } from '@/lib/cache';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';
import { triggerWebhooks } from '@/services/webhooks';
import { getImageById } from './queries';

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

/**
 * Find and permanently delete orphaned uploads (uploaded=0) older than the specified duration
 * These are image records where metadata was created but file upload never completed
 *
 * SAFETY: This function checks R2 before deletion. If a file exists in R2 but uploaded=0,
 * it auto-heals by marking it as uploaded instead of deleting.
 *
 * Returns: { deletedCount, healedCount }
 */
export async function cleanupOrphanedUploads(
  db: Database,
  r2Bucket: R2Bucket,
  maxAgeMs: number,
  env: Env
): Promise<{ deletedCount: number; healedCount: number }> {
  const cutoffTime = new Date(Date.now() - maxAgeMs).toISOString();

  // Find all images where uploaded=0 and created_at is older than the cutoff time
  const orphanedUploads = await db
    .select()
    .from(images)
    .where(and(eq(images.uploaded, 0), sql`${images.created_at} < ${cutoffTime}`));

  const logger = createLogger({ operation: 'cleanupOrphanedUploads' });
  logger.info('Found potential orphaned uploads to process', {
    count: orphanedUploads.length,
    cutoffTime,
  });

  // Import dependencies once before the loop (performance optimization)
  const { markImageAsUploaded } = await import('./mutations');
  const { VARIANT_PRESETS } = await import('@pixflare/config');
  const { enqueueVariantGenerationBatch } = await import('@/lib/queue');

  let deletedCount = 0;
  let healedCount = 0;

  for (const image of orphanedUploads) {
    try {
      // SAFETY CHECK: Verify if file exists in R2 before deletion
      const r2Key = buildR2Key(image.owner, image.album_slug, image.filename);
      const fileExists = await r2Bucket.head(r2Key);

      if (fileExists) {
        // File exists in R2 but uploaded=0 - this is a successful upload that didn't complete!
        // AUTO-HEAL: Mark as uploaded and trigger variant generation
        logger.info('Auto-healing orphaned upload (file exists in R2)', {
          imageId: image.id,
          filename: image.filename,
          owner: image.owner,
        });

        // Mark as uploaded
        await markImageAsUploaded(db, image.id, env, image.owner);

        // Enqueue variant generation
        if (env.VARIANT_QUEUE) {
          await enqueueVariantGenerationBatch(
            env.VARIANT_QUEUE,
            image.id,
            image.owner,
            image.album_slug,
            image.filename,
            [...VARIANT_PRESETS].filter((v) => v !== 'original')
          );
        }

        healedCount++;
        logger.info('Successfully healed orphaned upload', {
          imageId: image.id,
          filename: image.filename,
        });
      } else {
        // File does NOT exist in R2 - truly orphaned, safe to delete
        const success = await hardDeleteImage(
          db,
          r2Bucket,
          image.owner,
          image.id,
          env,
          undefined,
          undefined,
          undefined,
          false // Don't require soft-deleted (these are orphaned uploads)
        );
        if (success) {
          deletedCount++;
          logger.info('Cleaned up orphaned upload (no R2 file)', {
            imageId: image.id,
            filename: image.filename,
          });
        }
      }
    } catch (error) {
      logger.error('Failed to process orphaned upload', error, {
        imageId: image.id,
        filename: image.filename,
      });
      // Continue with other images even if one fails
    }
  }

  logger.info('Orphaned upload cleanup complete', { deletedCount, healedCount });

  return { deletedCount, healedCount };
}

/**
 * Check for storage consistency issues where uploaded=1 but R2 file is missing
 * This is the critical gap that cleanupOrphanedUploads() doesn't handle
 *
 * SAFETY: This function marks inconsistent records as uploaded=0, allowing the
 * existing orphan cleanup job to handle them (auto-heal if file reappears, or delete after 24h)
 *
 * Returns: { inconsistentCount, healedCount }
 */
export async function checkStorageConsistency(
  db: Database,
  r2Bucket: R2Bucket,
  maxAgeDays: number
): Promise<{ inconsistentCount: number; healedCount: number }> {
  const cutoffTime = new Date(Date.now() - maxAgeDays * 24 * 60 * 60 * 1000).toISOString();

  // Find recent uploaded images (uploaded=1) within the check window
  // We check recently uploaded images because older ones are less likely to have consistency issues
  const uploadedImages = await db
    .select()
    .from(images)
    .where(
      and(
        eq(images.uploaded, 1),
        sql`${images.created_at} > ${cutoffTime}`,
        sql`${images.deleted_at} IS NULL`
      )
    )
    .limit(1000); // Process in batches to avoid overwhelming R2 API

  const logger = createLogger({ operation: 'checkStorageConsistency' });
  logger.info('Checking storage consistency for uploaded images', {
    count: uploadedImages.length,
    checkWindow: `${maxAgeDays} days`,
  });

  let inconsistentCount = 0;
  let healedCount = 0;

  for (const image of uploadedImages) {
    try {
      // Check if file actually exists in R2
      const r2Key = buildR2Key(image.owner, image.album_slug, image.filename);
      const fileExists = await r2Bucket.head(r2Key);

      if (!fileExists) {
        // Database says uploaded=1, but R2 file is missing! This is the critical issue.
        logger.warn('Storage inconsistency detected: uploaded=1 but R2 file missing', {
          imageId: image.id,
          filename: image.filename,
          owner: image.owner,
          albumSlug: image.album_slug,
          r2Key,
          uploadedAt: image.created_at,
        });

        inconsistentCount++;

        // AUTO-HEAL: Mark as uploaded=0 so orphan cleanup can handle it
        // This is safe because:
        // 1. If file mysteriously reappears, orphan cleanup will auto-heal it back to uploaded=1
        // 2. If file is truly missing, orphan cleanup will delete after 24h grace period
        await db
          .update(images)
          .set({
            uploaded: 0,
            updated_at: new Date().toISOString(),
          })
          .where(eq(images.id, image.id));

        healedCount++;

        logger.info('Marked inconsistent image as uploaded=0 for orphan cleanup to process', {
          imageId: image.id,
          filename: image.filename,
          action: 'marked_as_unuploaded',
        });
      }
    } catch (error) {
      logger.error('Failed to check storage consistency for image', error, {
        imageId: image.id,
        filename: image.filename,
      });
      // Continue with other images even if one fails
    }
  }

  logger.info('Storage consistency check complete', {
    checkedCount: uploadedImages.length,
    inconsistentCount,
    healedCount,
  });

  return { inconsistentCount, healedCount };
}
