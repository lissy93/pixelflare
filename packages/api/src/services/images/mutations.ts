/**
 * Pixelflare CDN - Image Mutation Operations
 *
 * Functions for creating, updating, and deleting images
 */

import { images, imageTags, imageAliases, tags } from '@database';
import { eq, and } from 'drizzle-orm';
import {
  DEFAULT_ALBUM,
  type VariantPreset,
  DEFAULT_LICENSE,
  DEFAULT_VISIBILITY,
  DEFAULT_EXPIRATION,
  EXPIRATION_OPTIONS,
  type ExpirationKey,
} from '@pixflare/config';
import type {
  Image,
  ImageResource,
  CreateImageRequest,
  UpdateImageRequest,
  ReplaceImageRequest,
  Env,
} from '@pixflare/shared/types';
import {
  generateUniqueFilename,
  normalizeSlug,
  buildR2Key,
  buildR2VariantPrefix,
} from '@pixflare/shared/urls';
import { generateShortId, now } from '@pixflare/shared/utils';
import { invalidateImageCache } from '@/lib/cache';
import type { Database } from '@/lib/db';
import { generateSignedUploadUrl } from '@/lib/storage';
import { enableEncryption } from '@/services/encryption';
import { triggerWebhooks } from '@/services/webhooks';
import { getImage } from './queries';
import { imageToResource } from './utils';

/**
 * Create a new image record
 */
export async function createImage(
  db: Database,
  owner: string,
  request: CreateImageRequest,
  cdnHost: string,
  apiHost: string,
  uploadSecret: string,
  env: Env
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
  const expirationOption = EXPIRATION_OPTIONS.find((opt) => opt.key === expirationKey);
  const expirationDate = expirationOption?.duration
    ? new Date(Date.now() + expirationOption.duration).toISOString()
    : null;

  // Handle encryption
  let isEncrypted = 0;
  let keyVersion: number | null = null;

  if (request.encrypt && env.ENCRYPTION_ROOT_KEY) {
    const encryptionResult = await enableEncryption(owner, env);
    isEncrypted = 1;
    keyVersion = encryptionResult.version;
  }

  // Sign the URL first, so the record can store its token's id
  const {
    url: uploadUrl,
    expiresAt,
    tokenId,
  } = await generateSignedUploadUrl(id, apiHost, uploadSecret);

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
    permission: 'inherit', // Deprecated field, kept for DB compatibility
    expiration_date: expirationDate,
    uploaded: 0,
    variants_ready: '[]',
    deleted_at: null,
    created_at: timestamp,
    updated_at: timestamp,
    last_accessed_at: null,
    backup_status: 'pending',
    backup_synced_at: null,
    backup_s3_key: null,
    backup_error: null,
    is_encrypted: isEncrypted,
    key_version: keyVersion,
    embed_license: request.embed_license ? 1 : 0,
    upload_token_id: tokenId,
  };

  await db.insert(images).values(imageRecord);

  // Ensure tags exist and create tag associations
  if (tagSlugs.length > 0) {
    // Create tags that don't exist yet (ignore duplicates)
    for (const tagSlug of tagSlugs) {
      await db
        .insert(tags)
        .values({
          owner,
          tag_slug: tagSlug,
          description: null,
          color: null,
          created_at: timestamp,
          updated_at: timestamp,
        })
        .onConflictDoNothing();
    }

    // Create tag associations
    const tagRecords = tagSlugs.map((tag) => ({
      image_id: id,
      owner,
      tag_slug: tag,
    }));
    await db.insert(imageTags).values(tagRecords);
  }

  const resource = imageToResource(imageRecord, tagSlugs, cdnHost);
  resource.upload = { upload_url: uploadUrl, expires_at: expiresAt };

  return {
    image: resource,
    uploadUrl,
    expiresAt,
  };
}

/**
 * Mark an image as uploaded
 */
export async function markImageAsUploaded(
  db: Database,
  imageId: string,
  env: Env,
  owner: string
): Promise<void> {
  await db
    .update(images)
    .set({ uploaded: 1, updated_at: now() })
    .where(eq(images.id, imageId))
    .run();

  // Trigger webhooks (awaited to ensure execution before response)
  await triggerWebhooks(db, env, owner, 'image.uploaded', { image_id: imageId });
}

const claimedTokenId = (tokenId: string) => `claimed:${tokenId}`;

/** Claim an upload URL before its file is read, so each URL uploads once */
export async function claimUploadToken(
  db: Database,
  image: Pick<Image, 'id' | 'uploaded' | 'upload_token_id'>,
  tokenId: string
): Promise<'claimed' | 'done' | 'taken'> {
  // claimed already, so this is a retry or the first upload is still running
  if (image.upload_token_id === claimedTokenId(tokenId)) {
    return image.uploaded ? 'done' : 'taken';
  }

  // only matches the unclaimed token, so just one of two racing requests wins
  const result = await db
    .update(images)
    .set({ upload_token_id: claimedTokenId(tokenId) })
    .where(and(eq(images.id, image.id), eq(images.upload_token_id, tokenId)))
    .run();
  return result.meta.changes > 0 ? 'claimed' : 'taken';
}

/** Hand an upload URL back after a failed upload, so it can be retried */
export async function releaseUploadToken(
  db: Database,
  imageId: string,
  tokenId: string
): Promise<void> {
  const claimed = claimedTokenId(tokenId);
  await db
    .update(images)
    .set({ upload_token_id: tokenId })
    .where(and(eq(images.id, imageId), eq(images.upload_token_id, claimed)))
    .run();
}

/**
 * Update an image
 */
export async function updateImage(
  db: Database,
  owner: string,
  imageId: string,
  request: UpdateImageRequest,
  cdnHost: string,
  env: Env
): Promise<ImageResource | null> {
  const timestamp = now();

  // Check if image exists
  const existing = await getImage(db, owner, imageId, cdnHost);
  if (!existing) {
    return null;
  }

  // Prevent moving encrypted images (security check)
  if (request.album && existing.status.is_encrypted) {
    throw new Error('Cannot move encrypted images');
  }

  const updates: Partial<Image> = {
    updated_at: timestamp,
  };

  // Handle filename change
  if (request.filename && request.filename !== existing.filename) {
    const existingImages = await db
      .select({ filename: images.filename })
      .from(images)
      .where(eq(images.owner, owner));

    const existingFilenames = existingImages
      .map((img) => img.filename)
      .filter((f) => f !== existing.filename);

    updates.filename = generateUniqueFilename(request.filename, existingFilenames);
  }

  // Handle album change
  if (request.album && normalizeSlug(request.album) !== existing.album) {
    updates.album_slug = normalizeSlug(request.album);
  }

  // filename or album changed, copy R2 objects to the new location
  if (updates.filename || updates.album_slug) {
    const newAlbum = updates.album_slug ?? existing.album;
    const newFilename = updates.filename ?? existing.filename;

    const oldKey = buildR2Key(owner, existing.album, existing.filename);
    const object = await env.R2_BUCKET.get(oldKey);
    if (object) {
      await env.R2_BUCKET.put(buildR2Key(owner, newAlbum, newFilename), object.body, {
        httpMetadata: object.httpMetadata,
        customMetadata: object.customMetadata,
      });

      // variants too
      const oldPrefix = buildR2VariantPrefix(owner, existing.album, existing.filename);
      const newPrefix = buildR2VariantPrefix(owner, newAlbum, newFilename);
      const variants = await env.R2_BUCKET.list({ prefix: oldPrefix });
      for (const obj of variants.objects) {
        const variantObject = await env.R2_BUCKET.get(obj.key);
        if (variantObject) {
          await env.R2_BUCKET.put(newPrefix + obj.key.slice(oldPrefix.length), variantObject.body, {
            httpMetadata: variantObject.httpMetadata,
            customMetadata: variantObject.customMetadata,
          });
        }
      }
    }

    // old files stay put, alias remembers the old URL
    await db
      .insert(imageAliases)
      .values({
        alias_owner: owner,
        alias_album_slug: existing.album,
        alias_filename: existing.filename,
        image_id: imageId,
        created_at: timestamp,
      })
      .onConflictDoUpdate({
        target: [
          imageAliases.alias_owner,
          imageAliases.alias_album_slug,
          imageAliases.alias_filename,
        ],
        set: { image_id: imageId, created_at: timestamp },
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

  // Handle embed_license
  if (request.embed_license !== undefined) {
    updates.embed_license = request.embed_license ? 1 : 0;
  }

  // Handle visibility
  if (request.visibility !== undefined) {
    updates.visibility = request.visibility;
  }

  // Handle expiration
  if (request.expiration !== undefined) {
    const expirationKey = request.expiration as ExpirationKey;
    const expirationOption = EXPIRATION_OPTIONS.find((opt) => opt.key === expirationKey);
    updates.expiration_date = expirationOption?.duration
      ? new Date(Date.now() + expirationOption.duration).toISOString()
      : null;
  }

  // Handle privacy setting
  if (request.is_private !== undefined) {
    updates.is_private = request.is_private ? 1 : 0;
  }

  // Update image record
  if (Object.keys(updates).length > 1) {
    // More than just updated_at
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
      // Ensure tags exist (create if needed, ignore duplicates)
      for (const tagSlug of tagSlugs) {
        await db
          .insert(tags)
          .values({
            owner,
            tag_slug: tagSlug,
            description: null,
            color: null,
            created_at: timestamp,
            updated_at: timestamp,
          })
          .onConflictDoNothing();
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

  // Trigger webhooks (awaited to ensure execution before response)
  await triggerWebhooks(db, env, owner, 'image.updated', { image_id: imageId });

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
  cdnHost: string,
  env: Env,
  zoneId?: string,
  apiToken?: string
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

  const image = result[0];

  // Invalidate cache for this image (fire and forget)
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

  // Fetch tags
  const tagsResult = await db.select().from(imageTags).where(eq(imageTags.image_id, imageId));

  const tags = tagsResult.map((t) => t.tag_slug);

  // Trigger webhooks (awaited to ensure execution before response)
  await triggerWebhooks(db, env, owner, 'image.deleted', { image_id: imageId });

  return imageToResource(image, tags, cdnHost);
}

/**
 * Restore a soft-deleted image by clearing the deleted_at timestamp
 */
export async function restoreImage(
  db: Database,
  owner: string,
  imageId: string,
  cdnHost: string,
  env: Env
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
  const tagsResult = await db.select().from(imageTags).where(eq(imageTags.image_id, imageId));

  const tags = tagsResult.map((t) => t.tag_slug);

  // Trigger webhooks (awaited to ensure execution before response)
  await triggerWebhooks(db, env, owner, 'image.restored', { image_id: imageId });

  return imageToResource(result[0], tags, cdnHost);
}

/**
 * Request variant generation
 */
export async function requestVariants(
  db: Database,
  owner: string,
  imageId: string,
  _variantNames: VariantPreset[],
  cdnHost: string
): Promise<ImageResource | null> {
  const image = await getImage(db, owner, imageId, cdnHost);

  if (!image) {
    return null;
  }
  // TODO: Enqueue variant generation jobs. For now, we just return as-is
  return image;
}

/**
 * Replace an image file while preserving ID, filename, and album
 * Deletes existing variants and optionally updates metadata
 */
export async function replaceImage(
  db: Database,
  owner: string,
  imageId: string,
  request: ReplaceImageRequest,
  cdnHost: string,
  apiHost: string,
  uploadSecret: string,
  _env: Env
): Promise<{ image: ImageResource; uploadUrl: string; expiresAt: string } | null> {
  const timestamp = now();

  // Get existing image
  const existing = await getImage(db, owner, imageId, cdnHost);
  if (!existing) {
    return null;
  }

  // Validate: Don't allow replacing encrypted images (too complex for v1)
  // User must decrypt first, then replace
  if (existing.status.is_encrypted) {
    throw new Error('Cannot replace encrypted images. Please decrypt the image first.');
  }

  // A fresh upload URL, whose id makes the older ones stop working
  const {
    url: uploadUrl,
    expiresAt,
    tokenId,
  } = await generateSignedUploadUrl(imageId, apiHost, uploadSecret);

  // Prepare updates for the image record
  const updates: Partial<Image> = {
    updated_at: timestamp,
    uploaded: 0, // Mark as not uploaded until new file arrives
    variants_ready: '[]', // Clear variants list
    upload_token_id: tokenId,
  };

  // Update file metadata if provided
  if (request.content_type !== undefined) {
    updates.content_type = request.content_type;
  }
  if (request.size_bytes !== undefined) {
    updates.size_bytes = request.size_bytes;
  }
  if (request.width !== undefined) {
    updates.width = request.width;
  }
  if (request.height !== undefined) {
    updates.height = request.height;
  }

  // Handle metadata updates (same as updateImage)
  if (request.alt !== undefined) {
    updates.alt = request.alt;
  }
  if (request.nsfw !== undefined) {
    updates.nsfw = request.nsfw ? 1 : 0;
  }
  if (request.license !== undefined) {
    updates.license = request.license;
  }
  if (request.visibility !== undefined) {
    updates.visibility = request.visibility;
  }

  // Handle expiration
  if (request.expiration !== undefined) {
    const expirationKey = request.expiration as ExpirationKey;
    const expirationOption = EXPIRATION_OPTIONS.find((opt) => opt.key === expirationKey);
    updates.expiration_date = expirationOption?.duration
      ? new Date(Date.now() + expirationOption.duration).toISOString()
      : null;
  }

  // Update image record
  await db
    .update(images)
    .set(updates)
    .where(and(eq(images.id, imageId), eq(images.owner, owner)));

  // Handle tags update
  if (request.tags) {
    // Delete existing tags
    await db.delete(imageTags).where(eq(imageTags.image_id, imageId));

    // Insert new tags
    const tagSlugs = request.tags.map((tag) => normalizeSlug(tag));
    if (tagSlugs.length > 0) {
      // Ensure tags exist (create if needed, ignore duplicates)
      for (const tagSlug of tagSlugs) {
        await db
          .insert(tags)
          .values({
            owner,
            tag_slug: tagSlug,
            description: null,
            color: null,
            created_at: timestamp,
            updated_at: timestamp,
          })
          .onConflictDoNothing();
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

  // Get updated image
  const updatedImage = await getImage(db, owner, imageId, cdnHost);
  if (!updatedImage) {
    return null;
  }

  updatedImage.upload = { upload_url: uploadUrl, expires_at: expiresAt };

  return {
    image: updatedImage,
    uploadUrl,
    expiresAt,
  };
}
