/**
 * Image Expiration Service
 * Handles soft-deletion of expired images
 */

import { images } from '@database';
import { and, isNotNull, sql } from 'drizzle-orm';
import { now } from '@pixflare/shared/utils';
import { invalidateImageCache } from '@/lib/cache';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

const logger = createLogger({ operation: 'expiration' });

/**
 * Soft-delete all images that have passed their expiration date
 */
export async function softDeleteExpiredImages(
  db: Database,
  cdnHost: string,
  zoneId?: string,
  apiToken?: string
): Promise<number> {
  const currentTime = now();

  try {
    // Find all expired images that haven't been deleted yet
    const expiredImages = await db
      .select()
      .from(images)
      .where(
        and(
          isNotNull(images.expiration_date),
          sql`${images.expiration_date} <= ${currentTime}`,
          sql`${images.deleted_at} IS NULL`
        )
      )
      .all();

    if (expiredImages.length === 0) {
      logger.info('No expired images found');
      return 0;
    }

    logger.info('Found expired images', { count: expiredImages.length });

    // Soft-delete each expired image
    for (const image of expiredImages) {
      await db
        .update(images)
        .set({ deleted_at: currentTime })
        .where(sql`${images.id} = ${image.id}`)
        .run();

      // Invalidate cache (fire and forget)
      if (cdnHost && zoneId && apiToken) {
        invalidateImageCache(
          zoneId,
          apiToken,
          cdnHost,
          image.owner,
          image.album_slug,
          image.filename,
          image.variants_ready,
          image.id
        ).catch(() => {
          /* Cache invalidation is best-effort */
        });
      }
    }

    logger.info('Soft-deleted expired images', { count: expiredImages.length });
    return expiredImages.length;
  } catch (error) {
    logger.error('Failed to soft-delete expired images', error);
    throw error;
  }
}
