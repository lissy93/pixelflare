/**
 * PixelFlare CDN - Favourites Business Logic
 *
 * Functions for managing user's favourite images.
 */

import { eq, and, desc } from 'drizzle-orm';
import type { Database } from '../lib/db';
import { favourites, images } from '../../../database/schema';

/**
 * Add an image to favourites
 */
export async function addFavourite(
  db: Database,
  owner: string,
  imageId: string
): Promise<void> {
  const now = new Date().toISOString();

  await db.insert(favourites).values({
    owner,
    image_id: imageId,
    created_at: now,
  }).onConflictDoNothing();
}

/**
 * Remove an image from favourites
 */
export async function removeFavourite(
  db: Database,
  owner: string,
  imageId: string
): Promise<void> {
  await db.delete(favourites).where(and(
    eq(favourites.owner, owner),
    eq(favourites.image_id, imageId)
  ));
}

/**
 * Check if an image is favourited
 */
export async function isFavourited(
  db: Database,
  owner: string,
  imageId: string
): Promise<boolean> {
  const [result] = await db
    .select()
    .from(favourites)
    .where(and(
      eq(favourites.owner, owner),
      eq(favourites.image_id, imageId)
    ))
    .limit(1);

  return !!result;
}

/**
 * List all favourited image IDs for a user
 */
export async function listFavouritedImageIds(
  db: Database,
  owner: string
): Promise<string[]> {
  const results = await db
    .select({ image_id: favourites.image_id })
    .from(favourites)
    .where(eq(favourites.owner, owner))
    .orderBy(desc(favourites.created_at));

  return results.map(r => r.image_id);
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

  const results = await db
    .select({ image_id: favourites.image_id })
    .from(favourites)
    .where(and(
      eq(favourites.owner, owner),
      // Note: SQLite doesn't have IN operator in drizzle, need to use or()
    ));

  const favouritedSet = new Set(results.map(r => r.image_id));
  return new Map(imageIds.map(id => [id, favouritedSet.has(id)]));
}
