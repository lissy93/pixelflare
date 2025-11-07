/**
 * PixelFlare CDN - Image Business Logic
 *
 * Core functions for image management.
 */

import { eq, and, desc, sql, inArray, isNull } from 'drizzle-orm';
import type { R2Bucket } from '@cloudflare/workers-types';
import type { Database } from './d1';
import { images, imageTags, users, imageAliases } from '../../database/schema';
import { getFavouriteStatuses, isFavourited } from './favourites';
import type {
  Image,
  ImageResource,
  CreateImageRequest,
  UpdateImageRequest,
  ListImagesParams,
  PaginatedResponse,
  Env,
} from '@pixflare/shared/types';
import {
  buildCdnUrl,
  buildShortUrl,
  buildR2Key,
  generateUniqueFilename,
  normalizeSlug,
  stripExtension,
} from '@pixflare/shared/urls';
import { generateShortId, now, parseJsonSafe } from '@pixflare/shared/utils';
import {
  DEFAULT_ALBUM,
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  VARIANT_PRESETS,
  type VariantPreset,
} from '@pixflare/shared/constants';
import {
  DEFAULT_NSFW,
  DEFAULT_LICENSE,
  DEFAULT_VISIBILITY,
  DEFAULT_EXPIRATION,
  EXPIRATION_OPTIONS,
  type ExpirationKey,
} from '@pixflare/config';

/**
 * Convert database image row to API resource
 */
export function imageToResource(
  image: Image,
  tags: string[],
  cdnHost: string,
  is_favourited: boolean = false
): ImageResource {
  const variantsReady = parseJsonSafe<VariantPreset[]>(image.variants_ready, []);

  // Build variant URLs for ready variants
  const variantUrls: Record<string, string> = {};
  for (const variant of variantsReady) {
    variantUrls[variant] = buildCdnUrl(
      cdnHost,
      image.owner,
      image.album_slug,
      image.filename,
      variant
    );
  }

  return {
    id: image.id,
    owner: image.owner,
    filename: image.filename,
    album: image.album_slug,
    tags,
    urls: {
      default: buildCdnUrl(cdnHost, image.owner, image.album_slug, image.filename),
      variants: variantUrls,
      original: `r2://${buildR2Key(image.owner, image.album_slug, image.filename)}`,
    },
    upload: null, // Only set during creation
    info: {
      content_type: image.content_type,
      size_bytes: image.size_bytes,
      width: image.width,
      height: image.height,
    },
    status: {
      uploaded: Boolean(image.uploaded),
      deleted_at: image.deleted_at,
      variants_ready: variantsReady,
    },
    alt: image.alt,
    nsfw: Boolean(image.nsfw),
    license: image.license,
    visibility: image.visibility,
    expiration_date: image.expiration_date,
    is_private: Boolean(image.is_private),
    is_favourited,
    created_at: image.created_at,
    updated_at: image.updated_at,
  };
}

/**
 * List images with pagination
 */
export async function listImages(
  db: Database,
  owner: string,
  params: ListImagesParams,
  cdnHost: string
): Promise<PaginatedResponse<ImageResource>> {
  const limit = Math.min(params.limit || DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT);

  console.log('Listing images with params:', params);

  // Build query conditions
  const conditions = [eq(images.owner, owner)];

  if (!params.include_deleted) {
    conditions.push(isNull(images.deleted_at));
  }

  if (params.album) {
    conditions.push(eq(images.album_slug, normalizeSlug(params.album)));
  }

  // TODO: Add cursor-based pagination
  // For now, use simple limit-based pagination

  let query = db
    .select()
    .from(images)
    .where(and(...conditions))
    .orderBy(desc(images.created_at))
    .limit(limit + 1); // Fetch one extra to check if there's more

  const results = await query;
  const hasMore = results.length > limit;
  const imageRows = hasMore ? results.slice(0, limit) : results;

  // Fetch tags for all images
  const imageIds = imageRows.map((img) => img.id);
  const tagsRows = imageIds.length > 0
    ? await db
        .select()
        .from(imageTags)
        .where(inArray(imageTags.image_id, imageIds))
    : [];

  // Group tags by image ID
  const tagsByImageId = new Map<string, string[]>();
  for (const tagRow of tagsRows) {
    const existing = tagsByImageId.get(tagRow.image_id) || [];
    existing.push(tagRow.tag_slug);
    tagsByImageId.set(tagRow.image_id, existing);
  }

  // Filter by tag if specified
  let filteredImages = imageRows;
  if (params.tag) {
    const tagSlug = normalizeSlug(params.tag);
    filteredImages = imageRows.filter((img) => {
      const imgTags = tagsByImageId.get(img.id) || [];
      return imgTags.includes(tagSlug);
    });
  }

  // Fetch favourite statuses for all images
  const favouriteStatuses = await getFavouriteStatuses(
    db,
    owner,
    filteredImages.map(img => img.id)
  );

  // Convert to resources
  const resources = filteredImages.map((img) =>
    imageToResource(
      img,
      tagsByImageId.get(img.id) || [],
      cdnHost,
      favouriteStatuses.get(img.id) || false
    )
  );

  return {
    data: resources,
    next_cursor: hasMore ? imageRows[imageRows.length - 1].id : null,
  };
}

/**
 * Create a new image record
 */
export async function createImage(
  db: Database,
  owner: string,
  request: CreateImageRequest,
  cdnHost: string,
  apiHost: string
): Promise<{ image: ImageResource; uploadUrl: string; expiresAt: string }> {
  const timestamp = now();
  const albumSlug = request.album ? normalizeSlug(request.album) : DEFAULT_ALBUM;

  // Ensure filename is unique for this owner
  const existingImages = await db
    .select({ filename: images.filename })
    .from(images)
    .where(eq(images.owner, owner));

  const existingFilenames = existingImages.map((img) => img.filename);
  const uniqueFilename = generateUniqueFilename(request.filename, existingFilenames);

  // Generate short ID
  const id = generateShortId(6);

  // Normalize tags
  const tagSlugs = (request.tags || []).map((tag) => normalizeSlug(tag));

  // Calculate expiration date from expiration key
  const expirationKey = (request.expiration as ExpirationKey) || DEFAULT_EXPIRATION;
  const expirationOption = EXPIRATION_OPTIONS.find(opt => opt.key === expirationKey);
  const expirationDate = expirationOption?.duration
    ? new Date(Date.now() + expirationOption.duration).toISOString()
    : null;

  // Create image record with client-provided metadata
  const imageRecord: Image = {
    id,
    owner,
    filename: uniqueFilename,
    album_slug: albumSlug,
    content_type: request.content_type || null,
    size_bytes: request.size_bytes || null,
    width: request.width || null,
    height: request.height || null,
    alt: request.alt || null,
    is_private: 0,
    strip_metadata: request.strip_metadata ? 1 : 0,
    nsfw: request.nsfw ? 1 : 0,
    license: request.license || DEFAULT_LICENSE,
    visibility: request.visibility || DEFAULT_VISIBILITY,
    expiration_date: expirationDate,
    uploaded: 0,
    variants_ready: '[]',
    deleted_at: null,
    created_at: timestamp,
    updated_at: timestamp,
    last_accessed_at: null,
  };

  await db.insert(images).values(imageRecord);

  // Ensure tags exist and create tag associations
  if (tagSlugs.length > 0) {
    // Import tags table
    const { tags } = await import('../../database/schema');

    // Create tags that don't exist yet (ignore duplicates)
    for (const tagSlug of tagSlugs) {
      await db.insert(tags).values({
        owner,
        tag_slug: tagSlug,
        description: null,
        color: null,
        created_at: timestamp,
        updated_at: timestamp,
      }).onConflictDoNothing();
    }

    // Create tag associations
    const tagRecords = tagSlugs.map((tag) => ({
      image_id: id,
      owner,
      tag_slug: tag,
    }));
    await db.insert(imageTags).values(tagRecords);
  }

  // Generate upload URL
  const { generateSignedUploadUrl } = await import('./r2');
  const { url: uploadUrl, expiresAt } = await generateSignedUploadUrl(id, apiHost);

  const resource = imageToResource(imageRecord, tagSlugs, cdnHost);
  resource.upload = { upload_url: uploadUrl, expires_at: expiresAt };

  return {
    image: resource,
    uploadUrl,
    expiresAt,
  };
}

/**
 * Get a single image record by ID (without owner check, returns raw database row)
 */
export async function getImageById(
  db: Database,
  imageId: string
): Promise<Image | null> {
  const result = await db
    .select()
    .from(images)
    .where(eq(images.id, imageId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

/**
 * Get a single image by ID
 */
export async function getImage(
  db: Database,
  owner: string,
  imageId: string,
  cdnHost: string
): Promise<ImageResource | null> {
  const result = await db
    .select()
    .from(images)
    .where(and(eq(images.id, imageId), eq(images.owner, owner)))
    .limit(1);

  if (result.length === 0) {
    return null;
  }

  const image = result[0];

  // Fetch tags
  const tagsResult = await db
    .select()
    .from(imageTags)
    .where(eq(imageTags.image_id, imageId));

  const tags = tagsResult.map((t) => t.tag_slug);

  // Check if favourited
  const is_favourited = await isFavourited(db, owner, imageId);

  return imageToResource(image, tags, cdnHost, is_favourited);
}

/**
 * Update an image
 */
export async function updateImage(
  db: Database,
  owner: string,
  imageId: string,
  request: UpdateImageRequest,
  cdnHost: string
): Promise<ImageResource | null> {
  const timestamp = now();

  // Check if image exists
  const existing = await getImage(db, owner, imageId, cdnHost);
  if (!existing) {
    return null;
  }

  const updates: Partial<Image> = {
    updated_at: timestamp,
  };

  // Handle filename change (create alias for old URL)
  if (request.filename && request.filename !== existing.filename) {
    const existingImages = await db
      .select({ filename: images.filename })
      .from(images)
      .where(and(eq(images.owner, owner), eq(images.id, imageId)));

    const existingFilenames = existingImages
      .map((img) => img.filename)
      .filter((f) => f !== existing.filename);

    const uniqueFilename = generateUniqueFilename(request.filename, existingFilenames);
    updates.filename = uniqueFilename;

    // Create alias
    await db.insert(imageAliases).values({
      alias_owner: owner,
      alias_album_slug: existing.album,
      alias_filename: existing.filename,
      image_id: imageId,
      created_at: timestamp,
    });
  }

  // Handle album change
  if (request.album && normalizeSlug(request.album) !== existing.album) {
    updates.album_slug = normalizeSlug(request.album);

    // Create alias for old location
    await db.insert(imageAliases).values({
      alias_owner: owner,
      alias_album_slug: existing.album,
      alias_filename: existing.filename,
      image_id: imageId,
      created_at: timestamp,
    });
  }

  // Handle alt text
  if (request.alt !== undefined) {
    updates.alt = request.alt;
  }

  // Handle NSFW flag
  if (request.nsfw !== undefined) {
    updates.nsfw = request.nsfw ? 1 : 0;
  }

  // Handle license
  if (request.license !== undefined) {
    updates.license = request.license;
  }

  // Handle visibility
  if (request.visibility !== undefined) {
    updates.visibility = request.visibility;
  }

  // Handle expiration
  if (request.expiration !== undefined) {
    const expirationKey = request.expiration as ExpirationKey;
    const expirationOption = EXPIRATION_OPTIONS.find(opt => opt.key === expirationKey);
    updates.expiration_date = expirationOption?.duration
      ? new Date(Date.now() + expirationOption.duration).toISOString()
      : null;
  }

  // Handle privacy setting
  if (request.is_private !== undefined) {
    updates.is_private = request.is_private ? 1 : 0;
  }

  // Update image record
  if (Object.keys(updates).length > 1) { // More than just updated_at
    await db
      .update(images)
      .set(updates)
      .where(and(eq(images.id, imageId), eq(images.owner, owner)));
  }

  // Handle tags update
  if (request.tags) {
    // Delete existing tags
    await db.delete(imageTags).where(eq(imageTags.image_id, imageId));

    // Insert new tags
    const tagSlugs = request.tags.map((tag) => normalizeSlug(tag));
    if (tagSlugs.length > 0) {
      // Import tags table
      const { tags } = await import('../../database/schema');

      // Ensure tags exist (create if needed, ignore duplicates)
      for (const tagSlug of tagSlugs) {
        await db.insert(tags).values({
          owner,
          tag_slug: tagSlug,
          description: null,
          color: null,
          created_at: timestamp,
          updated_at: timestamp,
        }).onConflictDoNothing();
      }

      // Create tag associations
      const tagRecords = tagSlugs.map((tag) => ({
        image_id: imageId,
        owner,
        tag_slug: tag,
      }));
      await db.insert(imageTags).values(tagRecords);
    }
  }

  // Return updated image
  return await getImage(db, owner, imageId, cdnHost);
}

/**
 * Soft delete an image
 */
export async function deleteImage(
  db: Database,
  owner: string,
  imageId: string,
  cdnHost: string
): Promise<ImageResource | null> {
  const timestamp = now();

  const result = await db
    .update(images)
    .set({
      deleted_at: timestamp,
      updated_at: timestamp,
    })
    .where(and(eq(images.id, imageId), eq(images.owner, owner)))
    .returning();

  if (result.length === 0) {
    return null;
  }

  // Fetch tags
  const tagsResult = await db
    .select()
    .from(imageTags)
    .where(eq(imageTags.image_id, imageId));

  const tags = tagsResult.map((t) => t.tag_slug);

  return imageToResource(result[0], tags, cdnHost);
}

/**
 * Restore a soft-deleted image by clearing the deleted_at timestamp
 */
export async function restoreImage(
  db: Database,
  owner: string,
  imageId: string,
  cdnHost: string
): Promise<ImageResource | null> {
  const timestamp = now();

  const result = await db
    .update(images)
    .set({
      deleted_at: null,
      updated_at: timestamp,
    })
    .where(and(eq(images.id, imageId), eq(images.owner, owner)))
    .returning();

  if (result.length === 0) {
    return null;
  }

  // Fetch tags
  const tagsResult = await db
    .select()
    .from(imageTags)
    .where(eq(imageTags.image_id, imageId));

  const tags = tagsResult.map((t) => t.tag_slug);

  return imageToResource(result[0], tags, cdnHost);
}

/**
 * Request variant generation
 */
export async function requestVariants(
  db: Database,
  owner: string,
  imageId: string,
  variantNames: VariantPreset[],
  cdnHost: string
): Promise<ImageResource | null> {
  const image = await getImage(db, owner, imageId, cdnHost);

  if (!image) {
    return null;
  }

  // TODO: Enqueue variant generation jobs in Phase 7
  // For now, just return the image as-is

  return image;
}

/**
 * Permanently delete an image (hard delete)
 * Removes the R2 file and database records
 */
export async function hardDeleteImage(
  db: Database,
  r2Bucket: R2Bucket,
  imageId: string
): Promise<boolean> {
  // Get the image data first
  const imageData = await getImageById(db, imageId);

  if (!imageData) {
    return false;
  }

  // Delete from R2 storage
  const r2Key = buildR2Key(imageData.owner, imageData.album_slug, imageData.filename);

  try {
    await r2Bucket.delete(r2Key);

    // Also delete all variants if they exist
    const variantsReady = parseJsonSafe<VariantPreset[]>(imageData.variants_ready, []);
    for (const variant of variantsReady) {
      const variantKey = buildR2Key(imageData.owner, imageData.album_slug, imageData.filename, variant);
      await r2Bucket.delete(variantKey);
    }
  } catch (error) {
    console.error(`Failed to delete R2 object for image ${imageId}:`, error);
    // Continue with database deletion even if R2 deletion fails
  }

  // Delete tag associations
  await db.delete(imageTags).where(eq(imageTags.image_id, imageId));

  // Delete favourites
  const { favourites } = await import('../../database/schema');
  await db.delete(favourites).where(eq(favourites.image_id, imageId));

  // Delete image aliases
  await db.delete(imageAliases).where(eq(imageAliases.image_id, imageId));

  // Finally, delete the image record itself
  await db.delete(images).where(eq(images.id, imageId));

  return true;
}

/**
 * Find and permanently delete images that have been soft-deleted for more than the specified duration
 * Returns the number of images deleted
 */
export async function cleanupOldDeletedImages(
  db: Database,
  r2Bucket: R2Bucket,
  maxAgeMs: number
): Promise<number> {
  const cutoffTime = new Date(Date.now() - maxAgeMs).toISOString();

  // Find all images where deleted_at is older than the cutoff time
  const oldDeletedImages = await db
    .select()
    .from(images)
    .where(
      and(
        sql`${images.deleted_at} IS NOT NULL`,
        sql`${images.deleted_at} < ${cutoffTime}`
      )
    );

  console.log(`Found ${oldDeletedImages.length} images to permanently delete (deleted before ${cutoffTime})`);

  let deletedCount = 0;

  for (const image of oldDeletedImages) {
    try {
      const success = await hardDeleteImage(db, r2Bucket, image.id);
      if (success) {
        deletedCount++;
        console.log(`Permanently deleted image: ${image.id} (${image.filename})`);
      }
    } catch (error) {
      console.error(`Failed to hard delete image ${image.id}:`, error);
      // Continue with other images even if one fails
    }
  }

  return deletedCount;
}

/**
 * Ensure user exists (create if first login)
 */
export async function ensureUser(
  db: Database,
  owner: string,
  email?: string,
  displayName?: string
): Promise<void> {
  const timestamp = now();

  try {
    await db.insert(users).values({
      owner,
      display_name: displayName || null,
      email: email || null,
      created_at: timestamp,
      updated_at: timestamp,
    });
  } catch (error) {
    // User already exists, ignore
  }
}
