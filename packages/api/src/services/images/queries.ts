/**
 * Pixelflare CDN - Image Query Operations
 *
 * Functions for reading and listing images
 */

import type { D1Database } from '@cloudflare/workers-types';
import { images, imageTags, favourites } from '@database';
import { eq, and, desc, sql, inArray, or, exists } from 'drizzle-orm';
import { PAGINATION, DB_QUERY_BATCH_SIZE } from '@pixflare/config';
import type {
  Image,
  ImageResource,
  ListImagesParams,
  PaginatedResponse,
} from '@pixflare/shared/types';
import { normalizeSlug } from '@pixflare/shared/urls';
import { getCurrentDateUTC, getDateDaysAgo } from '@/lib/analytics';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';
import { imageIsVisible } from '@/lib/query-conditions';
import { getRolledUpDays, imageRowsQuery } from '@/services/analytics';
import { getFavouriteStatuses, isFavourited } from '../favourites';
import { buildFtsQuery, imageToResource } from './utils';

// Raw SQL twin of imageIsVisible, for the queries that can't go through drizzle
const VISIBLE_IMAGE_SQL = `i.deleted_at IS NULL AND (i.expiration_date IS NULL
  OR i.expiration_date > strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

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

  let imageRows: Image[] = [];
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
        : VISIBLE_IMAGE_SQL;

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

      // Cursor filtering for pagination (exclude cursor id to prevent dups)
      const cursorClause = cursorImage
        ? sort === 'bytes'
          ? `AND i.id != ? AND (i.size_bytes < ? OR (i.size_bytes = ? AND i.id < ?))`
          : sort === 'relevance'
            ? `AND i.id != ? AND i.id < ?`
            : `AND i.id != ? AND (i.created_at < ? OR (i.created_at = ? AND i.id < ?))`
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
          ? [cursorImage.id, cursorImage.size_bytes, cursorImage.size_bytes, cursorImage.id]
          : sort === 'relevance'
            ? [cursorImage.id, cursorImage.id]
            : [cursorImage.id, cursorImage.created_at, cursorImage.created_at, cursorImage.id]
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

        // Escape LIKE wildcards to prevent unexpected pattern matching
        const escapedSearch = params.search.toLowerCase().replace(/[%_]/g, '\\$&');
        const searchPattern = `%${escapedSearch}%`;
        // Explicit exclusion of cursor ID to prevent duplicates
        const likeCursorClause = cursorImage
          ? sort === 'bytes'
            ? `AND i.id != ? AND (i.size_bytes < ? OR (i.size_bytes = ? AND i.id < ?))`
            : `AND i.id != ? AND (i.created_at < ? OR (i.created_at = ? AND i.id < ?))`
          : '';

        const likeQueryText = `
          SELECT i.*
          FROM images i
          ${tags.length > 0 ? 'JOIN image_tags it ON it.image_id = i.id' : ''}
          ${params.is_favourited !== undefined ? 'LEFT JOIN favourites f ON f.image_id = i.id AND f.owner = ?' : ''}
          LEFT JOIN image_ai ia ON ia.image_id = i.id AND ia.owner = i.owner
          WHERE i.owner = ?
            AND (${deletedClause})
            ${params.album ? 'AND i.album_slug = ?' : ''}
            ${tagClause}
            ${params.dateFrom ? 'AND SUBSTR(i.created_at, 1, 10) >= ?' : ''}
            ${params.dateTo ? 'AND SUBSTR(i.created_at, 1, 10) <= ?' : ''}
            ${params.is_favourited !== undefined ? (params.is_favourited ? 'AND f.image_id IS NOT NULL' : 'AND f.image_id IS NULL') : ''}
            ${likeCursorClause}
            AND (
              LOWER(i.id) LIKE ?
              OR LOWER(i.filename) LIKE ?
              OR LOWER(i.alt) LIKE ?
              OR LOWER(ia.caption) LIKE ?
              OR LOWER(ia.labels_json) LIKE ?
            )
          ORDER BY ${orderByClause === 'bm25(images_fts) ASC' ? 'i.created_at DESC' : orderByClause}
          LIMIT ?
        `;

        const likeCursorParams = cursorImage
          ? sort === 'bytes'
            ? [cursorImage.id, cursorImage.size_bytes, cursorImage.size_bytes, cursorImage.id]
            : [cursorImage.id, cursorImage.created_at, cursorImage.created_at, cursorImage.id]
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
  } else if (sort === 'requests' && d1) {
    // Sort by total requests over the last 30 days (uses raw D1 + offset pagination)
    const requestCounts = imageRowsQuery(owner, {
      startDate: getDateDaysAgo(30),
      endDate: getCurrentDateUTC(),
      rolledUp: await getRolledUpDays(d1),
    });
    const pageOffset = params.offset || 0;

    const deletedClause = params.include_deleted ? '1=1' : VISIBLE_IMAGE_SQL;

    const albumClause = params.album ? `AND i.album_slug = ?` : '';
    const tags = Array.isArray(params.tag) ? params.tag : params.tag ? [params.tag] : [];
    const tagJoins = tags
      .map(
        (_, idx) => `JOIN image_tags it${idx} ON it${idx}.image_id = i.id AND it${idx}.tag_slug = ?`
      )
      .join('\n');

    const favJoin =
      params.is_favourited !== undefined
        ? `JOIN favourites f ON f.image_id = i.id AND f.owner = ?`
        : '';

    const dateFromClause = params.dateFrom ? `AND SUBSTR(i.created_at, 1, 10) >= ?` : '';
    const dateToClause = params.dateTo ? `AND SUBSTR(i.created_at, 1, 10) <= ?` : '';

    const queryText = `
      SELECT i.*, COALESCE(a.total_requests, 0) as total_requests
      FROM images i
      LEFT JOIN (
        SELECT image_id, SUM(requests) as total_requests
        FROM (${requestCounts.sql})
        GROUP BY image_id
      ) a ON a.image_id = i.id
      ${tagJoins}
      ${favJoin}
      WHERE i.owner = ?
        AND (${deletedClause})
        ${albumClause}
        ${dateFromClause}
        ${dateToClause}
      ORDER BY total_requests DESC, i.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const queryParams = [
      ...requestCounts.params,
      ...tags.map((t) => normalizeSlug(t)),
      ...(params.is_favourited !== undefined ? [owner] : []),
      owner,
      ...(params.album ? [normalizeSlug(params.album)] : []),
      ...(params.dateFrom ? [params.dateFrom] : []),
      ...(params.dateTo ? [params.dateTo] : []),
      limit + 1,
      pageOffset,
    ];

    const results = await d1
      .prepare(queryText)
      .bind(...queryParams)
      .all<Image>();

    if (results.success && results.results) {
      hasMore = results.results.length > limit;
      imageRows = hasMore ? results.results.slice(0, limit) : results.results;
    }
  } else {
    // Regular listing without FTS (no search query)
    const conditions = [eq(images.owner, owner)];

    if (!params.include_deleted) {
      conditions.push(imageIsVisible);
    }

    if (params.album) {
      conditions.push(eq(images.album_slug, normalizeSlug(params.album)));
    }

    // Tag filtering via EXISTS subquery (AND logic - image must have ALL specified tags)
    if (params.tag) {
      const tagsToFilter = Array.isArray(params.tag) ? params.tag : [params.tag];
      for (const t of tagsToFilter) {
        const tagSlug = normalizeSlug(t);
        conditions.push(
          exists(
            db
              .select()
              .from(imageTags)
              .where(and(eq(imageTags.image_id, images.id), eq(imageTags.tag_slug, tagSlug)))
          )
        );
      }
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
    // Explicit exclusion of cursor ID to prevent duplicates
    if (cursorImage) {
      // Always exclude the cursor image itself
      conditions.push(sql`${images.id} != ${cursorImage.id}`);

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

  // Optionally fetch tags and favourites (skip for better performance when not needed)
  const includeMetadata = params.include_metadata !== false; // Default to true
  const imageIds = imageRows.map((img) => img.id);
  const tagsByImageId = new Map<string, string[]>();

  if (includeMetadata && imageIds.length > 0) {
    const tagsRows: (typeof imageTags.$inferSelect)[] = [];

    for (let i = 0; i < imageIds.length; i += DB_QUERY_BATCH_SIZE) {
      const batch = imageIds.slice(i, i + DB_QUERY_BATCH_SIZE);
      const batchResults = await db
        .select()
        .from(imageTags)
        .where(inArray(imageTags.image_id, batch));
      tagsRows.push(...batchResults);
    }

    // Group tags by image ID
    for (const tagRow of tagsRows) {
      const existing = tagsByImageId.get(tagRow.image_id) || [];
      existing.push(tagRow.tag_slug);
      tagsByImageId.set(tagRow.image_id, existing);
    }
  }

  // Filter by tag(s) if specified.
  // For the non-search path this is a no-op (EXISTS conditions already filter in SQL).
  // For the FTS/LIKE search path this is still needed: the SQL uses IN (OR logic)
  // but we want AND logic when multiple tags are specified.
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

  // Fetch favourite statuses (only if metadata is needed)
  const favouriteStatuses = includeMetadata
    ? await getFavouriteStatuses(
        db,
        owner,
        filteredImages.map((img) => img.id)
      )
    : new Map<string, boolean>();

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
    next_cursor: hasMore ? (filteredImages[filteredImages.length - 1]?.id ?? null) : null,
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
    .where(and(eq(images.id, imageId), eq(images.owner, owner), imageIsVisible))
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

  const imagesResult: Image[] = [];

  for (let i = 0; i < imageIds.length; i += DB_QUERY_BATCH_SIZE) {
    const batch = imageIds.slice(i, i + DB_QUERY_BATCH_SIZE);
    const batchResults = await db
      .select()
      .from(images)
      .where(and(inArray(images.id, batch), eq(images.owner, owner), imageIsVisible));
    imagesResult.push(...batchResults);
  }

  if (imagesResult.length === 0) return [];

  const tagsResult: (typeof imageTags.$inferSelect)[] = [];
  for (let i = 0; i < imageIds.length; i += DB_QUERY_BATCH_SIZE) {
    const batch = imageIds.slice(i, i + DB_QUERY_BATCH_SIZE);
    const batchResults = await db
      .select()
      .from(imageTags)
      .where(inArray(imageTags.image_id, batch));
    tagsResult.push(...batchResults);
  }

  // Group tags by image ID
  const tagsByImage = new Map<string, string[]>();
  for (const tag of tagsResult) {
    const existing = tagsByImage.get(tag.image_id) || [];
    existing.push(tag.tag_slug);
    tagsByImage.set(tag.image_id, existing);
  }

  // Fetch favourite statuses in batches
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
