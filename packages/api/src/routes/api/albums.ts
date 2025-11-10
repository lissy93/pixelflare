/**
 * PixelFlare CDN - Albums API Router
 *
 * Album management endpoints
 */

import { Hono } from 'hono';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from '@/middleware/auth';
import { requireScopes } from '@/middleware/auth';
import { getDb } from '@/lib/db';
import { listAlbums, createAlbum, getAlbum, updateAlbum, deleteAlbum } from '@/services/albums';
import { ensureUser } from '@/services/images';
import { validateBody, schemas } from '@/lib/validation';
import { NotFoundError } from '@/lib/errors';

export const albumsRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * GET /albums - List albums
 */
albumsRouter.get('/', requireScopes('read'), async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const albums = await listAlbums(db, auth.owner);

  return c.json({ data: albums });
});

/**
 * POST /albums - Create album
 */
albumsRouter.post('/', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  // Validate request body
  const body = await validateBody(c, schemas.createAlbum);

  // Ensure user exists before creating album
  await ensureUser(db, auth.owner, auth.email);

  // Create album (will throw ConflictError if already exists)
  const album = await createAlbum(db, auth.owner, body);

  return c.json(album, 201);
});

/**
 * GET /albums/:album - Get album details
 */
albumsRouter.get('/:album', requireScopes('read'), async (c) => {
  const auth = c.get('auth');
  const albumSlug = c.req.param('album');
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
albumsRouter.patch('/:album', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const albumSlug = c.req.param('album');
  const db = getDb(c.env.DB);

  // Validate request body
  const body = await validateBody(c, schemas.updateAlbum);

  const album = await updateAlbum(db, auth.owner, albumSlug, body);

  if (!album) {
    throw new NotFoundError('Album not found');
  }

  return c.json(album);
});

/**
 * DELETE /albums/:album - Delete album
 */
albumsRouter.delete('/:album', requireScopes('delete'), async (c) => {
  const auth = c.get('auth');
  const albumSlug = c.req.param('album');
  const db = getDb(c.env.DB);

  // Delete album (will throw appropriate errors)
  const deleted = await deleteAlbum(db, auth.owner, albumSlug);

  if (!deleted) {
    throw new NotFoundError('Album not found');
  }

  return c.body(null, 204);
});
