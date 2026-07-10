/**
 * CDN Image Lookup
 * Database queries and validation for CDN image serving
 *
 * CRITICAL: This module is core to CDN performance and reliability.
 * Any changes must be thoroughly tested and maintain sub-10ms query times.
 */

import { images } from '@database';
import { eq, and, or, sql } from 'drizzle-orm';
import { VALID_IMAGE_FORMATS, type UrlSafeImageFormat } from '@pixflare/config';
import { extractRequestedFormat } from '@pixflare/shared';
import type { Database } from '@/lib/db';

/**
 * Image database record
 * Contains all metadata needed for CDN serving decisions
 */
export interface ImageRecord {
  id: string;
  owner: string;
  album_slug: string;
  filename: string;
  is_private: number; // SQLite boolean (0 or 1)
  visibility: string; // 'public' | 'unlisted' | 'private'
  is_encrypted: number; // SQLite boolean (0 or 1)
  key_version: number | null;
  deleted_at: string | null; // ISO timestamp or null
  uploaded: number; // SQLite boolean (0 or 1)
  content_type: string | null;
  width: number | null;
  height: number | null;
}

/**
 * Result of an image lookup operation
 *
 * @property found - True if any matching image was found (even if deleted)
 * @property deleted - True if image exists but is soft-deleted (deleted_at is set)
 * @property image - Full image record (undefined if deleted or not found)
 * @property requestedFormat - Format conversion requested (null for exact match or no conversion)
 */
export interface ImageLookupResult {
  found: boolean;
  deleted?: boolean;
  image?: ImageRecord;
  requestedFormat?: UrlSafeImageFormat | null;
}

/**
 * Lookup image by owner/album/filename path with format conversion support
 *
 * This is a CRITICAL function that handles all CDN image lookups. Performance
 * and correctness here directly impact user experience.
 *
 * **Matching Strategy:**
 * 1. Exact filename match (highest priority - no format conversion)
 * 2. Base filename without extension (e.g., "sunset.webp" finds "sunset")
 * 3. Cross-extension matching (e.g., "404.jpg" finds "404.png")
 *
 * **Performance:**
 * - Single database query using OR conditions (not N+1 queries)
 * - Leverages composite index on (owner, album_slug, filename)
 * - Target: <10ms query time even with multiple candidates
 *
 * **Examples:**
 * - Request "sunset.png" with DB "sunset.png" → exact match, no conversion
 * - Request "sunset.webp" with DB "sunset.png" → found, convert to webp
 * - Request "404.jpg" with DB "404.png" → found, convert to jpg
 * - Request "logo.avif" with DB "logo" → found, convert to avif
 *
 * @param db - Database connection
 * @param owner - Owner slug
 * @param album - Album slug
 * @param filename - Requested filename (may include format extension)
 * @returns Lookup result with image record and format conversion info
 */
export async function lookupImageByPath(
  db: Database,
  owner: string,
  album: string,
  filename: string
): Promise<ImageLookupResult> {
  const { baseFilename, requestedFormat } = extractRequestedFormat(filename);

  // Build candidate filenames to search
  const candidates: string[] = [filename]; // Always try exact match first

  if (requestedFormat) {
    // Add base filename (without extension)
    if (baseFilename !== filename) {
      candidates.push(baseFilename);
    }

    // Add all possible extensions for cross-format matching
    // Example: "404.jpg" will find "404.png", "404.webp", etc.
    for (const ext of VALID_IMAGE_FORMATS) {
      const candidateFilename = `${baseFilename}.${ext}`;
      if (!candidates.includes(candidateFilename)) {
        candidates.push(candidateFilename);
      }
    }
  }

  // Single query with OR conditions for all candidates
  // Database will use (owner, album_slug, filename) composite index efficiently
  // ORDER BY ensures exact matches are always preferred over cross-extension matches
  const result = await db
    .select()
    .from(images)
    .where(
      and(
        eq(images.owner, owner),
        eq(images.album_slug, album),
        or(...candidates.map((candidate) => eq(images.filename, candidate)))
      )
    )
    .orderBy(sql`CASE WHEN ${images.filename} = ${filename} THEN 0 ELSE 1 END`)
    .limit(1);

  if (result.length === 0) {
    return { found: false, requestedFormat };
  }

  const image = result[0];

  // Determine if format conversion is needed
  // No conversion if exact filename match
  const isExactMatch = image.filename === filename;
  const finalRequestedFormat = isExactMatch ? null : requestedFormat;

  return {
    found: true,
    deleted: !!image.deleted_at,
    image: image.deleted_at ? undefined : image,
    requestedFormat: finalRequestedFormat,
  };
}

/**
 * Lookup image by unique ID (for short URLs)
 *
 * Simpler than path-based lookup since ID is unique and no cross-extension
 * matching is needed. Format conversion is handled via query parameters.
 *
 * @param db - Database connection
 * @param id - Unique 6-character image ID
 * @param requestedFormat - Optional format conversion requested
 * @returns Lookup result with image record
 */
export async function lookupImageById(
  db: Database,
  id: string,
  requestedFormat?: UrlSafeImageFormat | null
): Promise<ImageLookupResult> {
  const result = await db.select().from(images).where(eq(images.id, id)).limit(1);

  if (result.length === 0) {
    return { found: false, requestedFormat };
  }

  if (result[0].deleted_at) {
    return { found: true, deleted: true, requestedFormat };
  }

  return { found: true, deleted: false, image: result[0], requestedFormat };
}

/**
 * Check if an image is private, via either the legacy flag or visibility
 */
export function isPrivateImage(image: ImageRecord): boolean {
  return image.is_private === 1 || image.visibility === 'private';
}

/**
 * Check if authenticated user can access a private image
 *
 * @param image - Image record to check
 * @param authenticatedOwner - Authenticated user's owner slug (null if not authenticated)
 * @returns True if image is public OR user is the owner
 */
export function checkImagePrivacy(image: ImageRecord, authenticatedOwner: string | null): boolean {
  if (!isPrivateImage(image)) {
    return true; // Public images accessible to all
  }
  return authenticatedOwner === image.owner;
}

/**
 * Check if image upload is complete
 *
 * Images are created in the database before upload completes.
 * This prevents serving incomplete images.
 *
 * @param image - Image record to check
 * @returns True if upload is complete
 */
export function checkImageUploaded(image: ImageRecord): boolean {
  return image.uploaded === 1;
}
