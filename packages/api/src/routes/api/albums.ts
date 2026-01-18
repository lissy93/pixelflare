/**
 * Pixelflare CDN - Albums API Router
 *
 * Album management endpoints with OpenAPI documentation
 */

import { getDb } from '@/lib/db';
import { NotFoundError } from '@/lib/errors';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import {
  listAlbumsRoute,
  createAlbumRoute,
  getAlbumRoute,
  updateAlbumRoute,
  deleteAlbumRoute,
} from '@/schemas/albums';
import { listAlbums, createAlbum, getAlbum, updateAlbum, deleteAlbum } from '@/services/albums';
import { ensureUserExists } from '@/services/users';

export const albumsRouter = createRouter();

// Apply scope requirements based on HTTP method
albumsRouter.use('*', requireScopesByMethod());

/**
 * GET /albums - List albums
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
albumsRouter.openapi(listAlbumsRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const albums = await listAlbums(db, auth.owner);

  return c.json({ data: albums });
});

/**
 * POST /albums - Create album
 */
albumsRouter.openapi(createAlbumRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  // Ensure user exists before creating album
  await ensureUserExists(db, auth.owner, auth.email || '', auth.owner);

  // Create album (will throw ConflictError if already exists)
  const album = await createAlbum(db, auth.owner, body, c.env);

  return c.json(album, 201);
});

/**
 * GET /albums/:album - Get album details
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
albumsRouter.openapi(getAlbumRoute, async (c) => {
  const auth = c.get('auth');
  const { album: albumSlug } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const album = await getAlbum(db, auth.owner, albumSlug);

  if (!album) {
    throw new NotFoundError('Album not found');
  }

  return c.json(album);
});

/**
 * PATCH /albums/:album - Update album
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
albumsRouter.openapi(updateAlbumRoute, async (c) => {
  const auth = c.get('auth');
  const { album: albumSlug } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  const album = await updateAlbum(db, auth.owner, albumSlug, body, c.env);

  if (!album) {
    throw new NotFoundError('Album not found');
  }

  return c.json(album);
});

/**
 * DELETE /albums/:album - Delete album
 */
albumsRouter.openapi(deleteAlbumRoute, async (c) => {
  const auth = c.get('auth');
  const { album: albumSlug } = c.req.valid('param');
  const db = getDb(c.env.DB);

  // Delete album (will throw appropriate errors)
  const deleted = await deleteAlbum(db, auth.owner, albumSlug, c.env);

  if (!deleted) {
    throw new NotFoundError('Album not found');
  }

  return c.body(null, 204);
});
