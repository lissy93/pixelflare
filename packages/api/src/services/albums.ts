/**
 * Pixelflare CDN - Album Business Logic
 *
 * Functions for album management.
 */

import { albums, images } from '@database';
import { eq, and, asc, desc, sql, isNull } from 'drizzle-orm';
import { DEFAULT_ALBUM } from '@pixflare/config';
import type {
  AlbumResource,
  CreateAlbumRequest,
  UpdateAlbumRequest,
  Env,
} from '@pixflare/shared/types';
import { normalizeSlug } from '@pixflare/shared/urls';
import { now } from '@pixflare/shared/utils';
import type { Database } from '@/lib/db';
import { ConflictError, ValidationError } from '@/lib/errors';
import { imageIsVisible } from '@/lib/query-conditions';
import { triggerWebhooks } from '@/services/webhooks';

/**
 * List all albums for an owner
 */
export async function listAlbums(db: Database, owner: string): Promise<AlbumResource[]> {
  // Get all albums
  const albumRows = await db
    .select()
    .from(albums)
    .where(eq(albums.owner, owner))
    .orderBy(desc(albums.is_favourited), asc(albums.album_slug));

  // Get image counts for each album
  const countResults = await db
    .select({
      album_slug: images.album_slug,
      count: sql<number>`count(*)`,
    })
    .from(images)
    .where(and(eq(images.owner, owner), imageIsVisible))
    .groupBy(images.album_slug);

  const countsByAlbum = new Map<string, number>();
  for (const result of countResults) {
    countsByAlbum.set(result.album_slug, result.count);
  }

  return albumRows.map((album) => ({
    album: album.album_slug,
    title: album.title,
    description: album.description,
    permission: (album.permission || 'private') as 'public' | 'private',
    count: countsByAlbum.get(album.album_slug) || 0,
    color: album.color,
    is_favourited: album.is_favourited,
    created_at: album.created_at,
    updated_at: album.updated_at,
  }));
}

/**
 * Get a single album
 */
export async function getAlbum(
  db: Database,
  owner: string,
  albumSlug: string
): Promise<AlbumResource | null> {
  const slug = normalizeSlug(albumSlug);

  const result = await db
    .select()
    .from(albums)
    .where(and(eq(albums.owner, owner), eq(albums.album_slug, slug)))
    .limit(1);

  if (result.length === 0) {
    return null;
  }

  const album = result[0];

  // Get image count (only visible images — excludes soft-deleted and expired)
  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(images)
    .where(and(eq(images.owner, owner), eq(images.album_slug, slug), imageIsVisible));

  const count = countResult[0]?.count || 0;

  return {
    album: album.album_slug,
    title: album.title,
    description: album.description,
    permission: (album.permission || 'private') as 'public' | 'private',
    count,
    color: album.color,
    is_favourited: album.is_favourited,
    created_at: album.created_at,
    updated_at: album.updated_at,
  };
}

/**
 * Create a new album
 */
export async function createAlbum(
  db: Database,
  owner: string,
  request: CreateAlbumRequest,
  env: Env
): Promise<AlbumResource> {
  const timestamp = now();
  const slug = normalizeSlug(request.album);

  // Check if album already exists
  const existing = await getAlbum(db, owner, slug);
  if (existing) {
    throw new ConflictError('Album already exists', { album: slug });
  }

  await db.insert(albums).values({
    owner,
    album_slug: slug,
    title: request.title,
    description: request.description || null,
    permission: request.permission || 'private',
    created_at: timestamp,
    updated_at: timestamp,
  });

  // Trigger webhooks (awaited to ensure execution before response)
  await triggerWebhooks(db, env, owner, 'album.created', { album: slug });

  return {
    album: slug,
    title: request.title,
    description: request.description || null,
    permission: request.permission || 'private',
    count: 0,
    color: null,
    is_favourited: false,
    created_at: timestamp,
    updated_at: timestamp,
  };
}

/**
 * Update an album
 */
export async function updateAlbum(
  db: Database,
  owner: string,
  albumSlug: string,
  request: UpdateAlbumRequest,
  env: Env
): Promise<AlbumResource | null> {
  const slug = normalizeSlug(albumSlug);
  const timestamp = now();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updates: any = {
    updated_at: timestamp,
  };

  if (request.title !== undefined) {
    updates.title = request.title;
  }

  if (request.description !== undefined) {
    updates.description = request.description;
  }

  if (request.permission !== undefined) {
    updates.permission = request.permission;
  }

  if (request.color !== undefined) {
    updates.color = request.color;
  }

  if (request.is_favourited !== undefined) {
    updates.is_favourited = request.is_favourited;
  }

  const result = await db
    .update(albums)
    .set(updates)
    .where(and(eq(albums.owner, owner), eq(albums.album_slug, slug)))
    .returning();

  if (result.length === 0) {
    return null;
  }

  // Trigger webhooks (awaited to ensure execution before response)
  await triggerWebhooks(db, env, owner, 'album.updated', { album: slug });

  return await getAlbum(db, owner, slug);
}

/**
 * Delete an album
 */
export async function deleteAlbum(
  db: Database,
  owner: string,
  albumSlug: string,
  env: Env
): Promise<boolean> {
  const slug = normalizeSlug(albumSlug);

  // Don't allow deleting the default album
  if (slug === DEFAULT_ALBUM) {
    throw new ValidationError('Cannot delete default album', { album: slug });
  }

  // Check if album has images
  const imageCount = await db
    .select({ count: sql<number>`count(*)` })
    .from(images)
    .where(and(eq(images.owner, owner), eq(images.album_slug, slug), isNull(images.deleted_at)));

  if ((imageCount[0]?.count || 0) > 0) {
    // Mark all images in the album for deletion (soft delete)
    const deletionTimestamp = now();
    await db
      .update(images)
      .set({
        deleted_at: deletionTimestamp,
        updated_at: deletionTimestamp,
      })
      .where(
        and(
          eq(images.owner, owner),
          eq(images.album_slug, slug),
          isNull(images.deleted_at) // Only delete images that aren't already deleted
        )
      );
  }

  // Delete the album
  const result = await db
    .delete(albums)
    .where(and(eq(albums.owner, owner), eq(albums.album_slug, slug)))
    .returning();

  const success = result.length > 0;

  if (success) {
    // Trigger webhooks (awaited to ensure execution before response)
    await triggerWebhooks(db, env, owner, 'album.deleted', { album: slug });
  }

  return success;
}

/**
 * Ensure default album exists for user
 */
export async function ensureDefaultAlbum(db: Database, owner: string): Promise<void> {
  const timestamp = now();

  try {
    await db.insert(albums).values({
      owner,
      album_slug: DEFAULT_ALBUM,
      title: 'Images',
      description: 'Default album for images',
      created_at: timestamp,
      updated_at: timestamp,
    });
  } catch {
    // Album already exists, ignore
  }
}
