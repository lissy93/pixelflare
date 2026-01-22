/**
 * Pixelflare CDN - Favourites Business Logic
 *
 * Functions for managing user's favourite images.
 */

import { favourites } from '@database';
import { eq, and, desc, inArray } from 'drizzle-orm';
import { DB_QUERY_BATCH_SIZE } from '@pixflare/config';
import type { Database } from '@/lib/db';

/**
 * Add an image to favourites
 */
export async function addFavourite(db: Database, owner: string, imageId: string): Promise<void> {
  const now = new Date().toISOString();

  await db
    .insert(favourites)
    .values({
      owner,
      image_id: imageId,
      created_at: now,
    })
    .onConflictDoNothing();
}

/**
 * Remove an image from favourites
 */
export async function removeFavourite(db: Database, owner: string, imageId: string): Promise<void> {
  await db
    .delete(favourites)
    .where(and(eq(favourites.owner, owner), eq(favourites.image_id, imageId)));
}

/**
 * Check if an image is favourited
 */
export async function isFavourited(db: Database, owner: string, imageId: string): Promise<boolean> {
  const [result] = await db
    .select()
    .from(favourites)
    .where(and(eq(favourites.owner, owner), eq(favourites.image_id, imageId)))
    .limit(1);

  return !!result;
}

/**
 * List all favourited image IDs for a user
 */
export async function listFavouritedImageIds(db: Database, owner: string): Promise<string[]> {
  const results = await db
    .select({ image_id: favourites.image_id })
    .from(favourites)
    .where(eq(favourites.owner, owner))
    .orderBy(desc(favourites.created_at));

  return results.map((r) => r.image_id);
}

/**
 * Get favourite status for multiple images
 */
export async function getFavouriteStatuses(
  db: Database,
  owner: string,
  imageIds: string[]
): Promise<Map<string, boolean>> {
  if (imageIds.length === 0) return new Map();

  const results: { image_id: string }[] = [];

  for (let i = 0; i < imageIds.length; i += DB_QUERY_BATCH_SIZE) {
    const batch = imageIds.slice(i, i + DB_QUERY_BATCH_SIZE);
    const batchResults = await db
      .select({ image_id: favourites.image_id })
      .from(favourites)
      .where(and(eq(favourites.owner, owner), inArray(favourites.image_id, batch)));
    results.push(...batchResults);
  }

  const favouritedSet = new Set(results.map((r) => r.image_id));
  return new Map(imageIds.map((id) => [id, favouritedSet.has(id)]));
}
