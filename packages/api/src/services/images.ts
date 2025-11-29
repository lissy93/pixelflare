/**
 * PixelFlare CDN - Image Business Logic
 *
 * Core functions for image management.
 */

import type { R2Bucket, D1Database } from '@cloudflare/workers-types';
import { images, imageTags, imageAliases, favourites } from '@database';
import { eq, and, desc, sql, inArray, isNull, or, exists } from 'drizzle-orm';
import { MAX_IMAGE_TITLE_TRUNCATION } from '@pixflare/config';
import {
  DEFAULT_ALBUM,
  type VariantPreset,
  PAGINATION,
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
  ListImagesParams,
  PaginatedResponse,
} from '@pixflare/shared/types';
import {
  buildCdnUrl,
  buildR2Key,
  buildR2VariantKey,
  generateUniqueFilename,
  normalizeSlug,
} from '@pixflare/shared/urls';
import { generateShortId, now, parseJsonSafe } from '@pixflare/shared/utils';
import { getFavouriteStatuses, isFavourited } from './favourites';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

/**
 * Build FTS5 MATCH query with prefix matching
 * Note: FTS5 only supports suffix wildcards (term*), not substring matching
 */
function buildFtsQuery(searchQuery: string): string {
  // Sanitize query - remove potentially problematic characters
  const sanitized = searchQuery
    .replace(/[^a-zA-Z0-9\s-_]/g, ' ')
    .trim()
    .slice(0, MAX_IMAGE_TITLE_TRUNCATION);

  if (!sanitized) return '';

  // Tokenize query - split on whitespace AND special chars (hyphens, underscores)
  // to match how FTS5 tokenizes (it treats these as word separators)
  const terms = sanitized.split(/[\s\-_]+/).filter((t) => t.length > 0);
  if (terms.length === 0) return '';

  // Build FTS5 query with field boosting and prefix matching
  const termQueries = terms.map((term) => {
    const parts = [];
    const lowerTerm = term.toLowerCase();

    // Filename gets highest priority (boost ~3x via repetition)
    parts.push(`filename:${lowerTerm}*`);
    parts.push(`filename:${lowerTerm}*`);
    parts.push(`filename:${lowerTerm}*`);

    // Alt text (boost ~2x)
    parts.push(`alt:${lowerTerm}*`);
    parts.push(`alt:${lowerTerm}*`);

    // AI-generated caption (boost ~2x for semantic search)
    parts.push(`ai_caption:${lowerTerm}*`);
    parts.push(`ai_caption:${lowerTerm}*`);

    // AI-generated labels (boost ~1.5x)
    parts.push(`ai_labels:${lowerTerm}*`);
    parts.push(`ai_labels:${lowerTerm}*`);

    // Tags and album
    parts.push(`tags_csv:${lowerTerm}*`);
    parts.push(`album_slug:${lowerTerm}*`);

    // For longer terms (≥3 chars), also add partial prefix for typo tolerance
    if (term.length >= 3) {
      const partial = term.slice(0, Math.floor(term.length * 0.7));
      parts.push(`filename:${partial}*`);
    }

    return `(${parts.join(' OR ')})`;
  });

  // Join all terms with AND - all terms must match somewhere
  return termQueries.join(' AND ');
}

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
    // eslint-disable-next-line security/detect-object-injection -- Safe: variant is from parsed VariantPreset array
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
  cdnHost: string,
  d1?: D1Database
): Promise<PaginatedResponse<ImageResource>> {
  const limit = Math.min(params.limit || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const sort = params.sort || 'recent';

  const logger = createLogger({ operation: 'listImages', owner });
  logger.debug('Listing images', { params });

  let imageRows: Image[];
  let hasMore = false;

  // Fetch cursor image if provided (for pagination)
  let cursorImage: Image | undefined;
  if (params.cursor) {
    const cursorResult = await db
      .select()
      .from(images)
      .where(and(eq(images.id, params.cursor), eq(images.owner, owner)))
      .limit(1);
    cursorImage = cursorResult[0];
  }

  // Use FTS5 search when search query is provided
  if (params.search && params.search.trim() && d1) {
    const ftsQuery = buildFtsQuery(params.search);

    if (!ftsQuery) {
      // Invalid search query, return empty results
      return { data: [], next_cursor: null };
    }

    try {
      // Build FTS5 search query with bm25 ranking
      // Note: Use raw D1 API for FTS queries
      const orderByClause =
        sort === 'relevance'
          ? 'bm25(images_fts) ASC' // BM25 ascending (lower scores = more relevant)
          : sort === 'bytes'
            ? 'i.size_bytes DESC'
            : 'i.created_at DESC';

      const deletedClause = params.include_deleted
        ? '1=1' // Include all
        : 'i.deleted_at IS NULL';

      const albumClause = params.album ? `AND i.album_slug = ?` : '';

      // Tag filtering via join if specified
      const tags = Array.isArray(params.tag) ? params.tag : params.tag ? [params.tag] : [];
      const tagJoin = tags.length > 0 ? `JOIN image_tags it ON it.image_id = i.id` : '';

      const tagClause =
        tags.length > 0 ? `AND it.tag_slug IN (${tags.map(() => '?').join(', ')})` : '';

      // Date range filtering - created_at is ISO 8601 text, so we can use SUBSTR or direct comparison
      // For date-only comparison, we compare the first 10 chars (YYYY-MM-DD)
      const dateFromClause = params.dateFrom ? `AND SUBSTR(i.created_at, 1, 10) >= ?` : '';

      const dateToClause = params.dateTo ? `AND SUBSTR(i.created_at, 1, 10) <= ?` : '';

      // Favourites filtering via join if specified
      const favJoin =
        params.is_favourited !== undefined
          ? `LEFT JOIN favourites f ON f.image_id = i.id AND f.owner = ?`
          : '';

      const favClause =
        params.is_favourited !== undefined
          ? params.is_favourited
            ? `AND f.image_id IS NOT NULL`
            : `AND f.image_id IS NULL`
          : '';

      // Cursor filtering for pagination
      const cursorClause = cursorImage
        ? sort === 'bytes'
          ? `AND (i.size_bytes < ? OR (i.size_bytes = ? AND i.id < ?))`
          : sort === 'relevance'
            ? `AND i.id < ?`
            : `AND (i.created_at < ? OR (i.created_at = ? AND i.id < ?))`
        : '';

      const queryText = `
        SELECT i.*, bm25(images_fts) as rank
        FROM images_fts
        JOIN images i ON i.id = images_fts.image_id
        ${tagJoin}
        ${favJoin}
        WHERE i.owner = ?
          AND ${deletedClause}
          ${albumClause}
          ${tagClause}
          ${dateFromClause}
          ${dateToClause}
          ${favClause}
          ${cursorClause}
          AND images_fts MATCH ?
        ORDER BY ${orderByClause}
        LIMIT ?
      `;

      const cursorParams = cursorImage
        ? sort === 'bytes'
          ? [cursorImage.size_bytes, cursorImage.size_bytes, cursorImage.id]
          : sort === 'relevance'
            ? [cursorImage.id]
            : [cursorImage.created_at, cursorImage.created_at, cursorImage.id]
        : [];

      const queryParams = [
        owner,
        ...(params.is_favourited !== undefined ? [owner] : []),
        ...(params.album ? [normalizeSlug(params.album)] : []),
        ...tags.map((t) => normalizeSlug(t)),
        ...(params.dateFrom ? [params.dateFrom] : []),
        ...(params.dateTo ? [params.dateTo] : []),
        ...cursorParams,
        ftsQuery,
        limit + 1,
      ];

      const results = await d1
        .prepare(queryText)
        .bind(...queryParams)
        .all<Image>();

      if (!results.success) {
        logger.error('FTS search query failed', results.error, { query: params.search });
        // Fall back to LIKE-based substring search
        imageRows = [];
      } else if (!results.results || results.results.length === 0) {
        // FTS returned no results, try LIKE-based substring search as fallback
        imageRows = [];
      } else {
        hasMore = results.results.length > limit;
        imageRows = hasMore ? results.results.slice(0, limit) : results.results;
      }

      // If FTS returned no results, try substring LIKE search
      if (imageRows.length === 0) {
        logger.debug('FTS returned no results, trying LIKE-based substring search', {
          query: params.search,
        });

        const searchPattern = `%${params.search.toLowerCase()}%`;
        const likeCursorClause = cursorImage
          ? sort === 'bytes'
            ? `AND (i.size_bytes < ? OR (i.size_bytes = ? AND i.id < ?))`
            : `AND (i.created_at < ? OR (i.created_at = ? AND i.id < ?))`
          : '';

        const likeQueryText = `
          SELECT i.*
          FROM images i
          ${tags.length > 0 ? 'JOIN image_tags it ON it.image_id = i.id' : ''}
          ${params.is_favourited !== undefined ? 'LEFT JOIN favourites f ON f.image_id = i.id AND f.owner = ?' : ''}
          LEFT JOIN image_ai ia ON ia.image_id = i.id AND ia.owner = i.owner
          WHERE i.owner = ?
            AND ${deletedClause}
            ${params.album ? 'AND i.album_slug = ?' : ''}
            ${tagClause}
            ${params.dateFrom ? 'AND SUBSTR(i.created_at, 1, 10) >= ?' : ''}
            ${params.dateTo ? 'AND SUBSTR(i.created_at, 1, 10) <= ?' : ''}
            ${params.is_favourited !== undefined ? (params.is_favourited ? 'AND f.image_id IS NOT NULL' : 'AND f.image_id IS NULL') : ''}
            ${likeCursorClause}
            AND (
              LOWER(i.filename) LIKE ?
              OR LOWER(i.alt) LIKE ?
              OR LOWER(ia.caption) LIKE ?
              OR LOWER(ia.labels_json) LIKE ?
            )
          ORDER BY ${orderByClause === 'bm25(images_fts) ASC' ? 'i.created_at DESC' : orderByClause}
          LIMIT ?
        `;

        const likeCursorParams = cursorImage
          ? sort === 'bytes'
            ? [cursorImage.size_bytes, cursorImage.size_bytes, cursorImage.id]
            : [cursorImage.created_at, cursorImage.created_at, cursorImage.id]
          : [];

        const likeParams = [
          ...(params.is_favourited !== undefined ? [owner] : []),
          owner,
          ...(params.album ? [normalizeSlug(params.album)] : []),
          ...tags.map((t) => normalizeSlug(t)),
          ...(params.dateFrom ? [params.dateFrom] : []),
          ...(params.dateTo ? [params.dateTo] : []),
          ...likeCursorParams,
          searchPattern,
          searchPattern,
          searchPattern,
          searchPattern,
          limit + 1,
        ];

        const likeResults = await d1
          .prepare(likeQueryText)
          .bind(...likeParams)
          .all<Image>();

        if (likeResults.success && likeResults.results) {
          hasMore = likeResults.results.length > limit;
          imageRows = hasMore ? likeResults.results.slice(0, limit) : likeResults.results;
        }
      }
    } catch (error) {
      logger.error('FTS search failed', error, { query: params.search, owner });
      // Return empty results instead of throwing to prevent 500 errors
      return { data: [], next_cursor: null };
    }
  } else {
    // Regular listing without FTS (no search query)
    const conditions = [eq(images.owner, owner)];

    if (!params.include_deleted) {
      conditions.push(isNull(images.deleted_at));
    }

    if (params.album) {
      conditions.push(eq(images.album_slug, normalizeSlug(params.album)));
    }

    // Date range filtering - created_at is ISO 8601 text (YYYY-MM-DDTHH:MM:SS.sssZ)
    // Extract date part (first 10 chars) for comparison
    if (params.dateFrom) {
      conditions.push(sql`SUBSTR(${images.created_at}, 1, 10) >= ${params.dateFrom}`);
    }

    if (params.dateTo) {
      conditions.push(sql`SUBSTR(${images.created_at}, 1, 10) <= ${params.dateTo}`);
    }

    // Favourites filtering
    if (params.is_favourited !== undefined) {
      if (params.is_favourited) {
        // Image must be favourited
        conditions.push(
          exists(
            db
              .select()
              .from(favourites)
              .where(and(eq(favourites.image_id, images.id), eq(favourites.owner, owner)))
          )
        );
      } else {
        // Image must NOT be favourited
        conditions.push(
          sql`NOT EXISTS (
            SELECT 1 FROM favourites f
            WHERE f.image_id = ${images.id}
            AND f.owner = ${owner}
          )`
        );
      }
    }

    // Cursor filtering for pagination
    if (cursorImage) {
      if (sort === 'bytes') {
        // Sort by size_bytes DESC, then id DESC for tie-breaking
        conditions.push(
          or(
            sql`${images.size_bytes} < ${cursorImage.size_bytes}`,
            and(
              sql`${images.size_bytes} = ${cursorImage.size_bytes}`,
              sql`${images.id} < ${cursorImage.id}`
            )
          )!
        );
      } else {
        // Sort by created_at DESC, then id DESC for tie-breaking
        conditions.push(
          or(
            sql`${images.created_at} < ${cursorImage.created_at}`,
            and(
              sql`${images.created_at} = ${cursorImage.created_at}`,
              sql`${images.id} < ${cursorImage.id}`
            )
          )!
        );
      }
    }

    const orderBy = sort === 'bytes' ? desc(images.size_bytes) : desc(images.created_at);

    const query = db
      .select()
      .from(images)
      .where(and(...conditions))
      .orderBy(orderBy)
      .limit(limit + 1);

    const results = await query;
    hasMore = results.length > limit;
    imageRows = hasMore ? results.slice(0, limit) : results;
  }

  // Fetch tags for all images
  const imageIds = imageRows.map((img) => img.id);
  const tagsRows =
    imageIds.length > 0
      ? await db.select().from(imageTags).where(inArray(imageTags.image_id, imageIds))
      : [];

  // Group tags by image ID
  const tagsByImageId = new Map<string, string[]>();
  for (const tagRow of tagsRows) {
    const existing = tagsByImageId.get(tagRow.image_id) || [];
    existing.push(tagRow.tag_slug);
    tagsByImageId.set(tagRow.image_id, existing);
  }

  // Filter by tag(s) if specified
  let filteredImages = imageRows;
  if (params.tag) {
    const tagsToFilter = Array.isArray(params.tag) ? params.tag : [params.tag];
    const tagSlugs = tagsToFilter.map((t) => normalizeSlug(t));

    filteredImages = imageRows.filter((img) => {
      const imgTags = tagsByImageId.get(img.id) || [];
      // Image must have ALL specified tags (AND logic)
      return tagSlugs.every((tagSlug) => imgTags.includes(tagSlug));
    });
  }

  // Fetch favourite statuses for all images
  const favouriteStatuses = await getFavouriteStatuses(
    db,
    owner,
    filteredImages.map((img) => img.id)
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
  apiHost: string,
  uploadSecret: string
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
    const { tags } = await import('../../../database/schema');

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

  // Generate upload URL with HMAC-signed token
  const { generateSignedUploadUrl } = await import('../lib/storage');
  const { url: uploadUrl, expiresAt } = await generateSignedUploadUrl(id, apiHost, uploadSecret);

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
export async function getImageById(db: Database, imageId: string): Promise<Image | null> {
  const result = await db.select().from(images).where(eq(images.id, imageId)).limit(1);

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
  const tagsResult = await db.select().from(imageTags).where(eq(imageTags.image_id, imageId));

  const tags = tagsResult.map((t) => t.tag_slug);

  // Check if favourited
  const is_favourited = await isFavourited(db, owner, imageId);

  return imageToResource(image, tags, cdnHost, is_favourited);
}

/**
 * Get multiple images by IDs (batch operation)
 */
export async function getImagesBatch(
  db: Database,
  owner: string,
  imageIds: string[],
  cdnHost: string
): Promise<ImageResource[]> {
  if (imageIds.length === 0) return [];

  // Fetch all images in a single query
  const imagesResult = await db
    .select()
    .from(images)
    .where(and(inArray(images.id, imageIds), eq(images.owner, owner)));

  if (imagesResult.length === 0) return [];

  // Fetch all tags in a single query
  const tagsResult = await db.select().from(imageTags).where(inArray(imageTags.image_id, imageIds));

  // Group tags by image ID
  const tagsByImage = new Map<string, string[]>();
  for (const tag of tagsResult) {
    const existing = tagsByImage.get(tag.image_id) || [];
    existing.push(tag.tag_slug);
    tagsByImage.set(tag.image_id, existing);
  }

  // Fetch favourite statuses in a single query
  const favouriteStatuses = await getFavouriteStatuses(db, owner, imageIds);

  // Build resources
  return imagesResult.map((image) =>
    imageToResource(
      image,
      tagsByImage.get(image.id) || [],
      cdnHost,
      favouriteStatuses.get(image.id) || false
    )
  );
}

/**
 * Mark an image as uploaded
 */
export async function markImageAsUploaded(db: Database, imageId: string): Promise<void> {
  await db
    .update(images)
    .set({ uploaded: 1, updated_at: now() })
    .where(eq(images.id, imageId))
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
      // Import tags table
      const { tags } = await import('../../../database/schema');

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
  const tagsResult = await db.select().from(imageTags).where(eq(imageTags.image_id, imageId));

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
  const tagsResult = await db.select().from(imageTags).where(eq(imageTags.image_id, imageId));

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
  _variantNames: VariantPreset[],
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
  owner: string,
  imageId: string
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
  const { favourites } = await import('../../../database/schema');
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
    .where(and(sql`${images.deleted_at} IS NOT NULL`, sql`${images.deleted_at} < ${cutoffTime}`));

  const logger = createLogger({ operation: 'cleanupOldDeletedImages' });
  logger.info('Found old deleted images to cleanup', {
    count: oldDeletedImages.length,
    cutoffTime,
  });

  let deletedCount = 0;

  for (const image of oldDeletedImages) {
    try {
      const success = await hardDeleteImage(db, r2Bucket, image.owner, image.id);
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

