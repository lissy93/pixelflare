/**
 * PixelFlare CDN - Albums API Router
 *
 * Album management endpoints
 */

import { Hono } from 'hono';
import type { Env, CreateAlbumRequest, UpdateAlbumRequest } from '@pixflare/shared/types';
import type { AuthContext } from '../../middleware/auth';
import { requireScopes } from '../../middleware/auth';
import { getDb } from '../../lib/db';
import { badRequest, notFound, conflict, parseJsonBody, validateRequired, internalError } from '../../utils/responses';
import { listAlbums, createAlbum, getAlbum, updateAlbum, deleteAlbum } from '../../services/albums';
import { ensureUser } from '../../services/images';

export const albumsRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * GET /albums - List albums
 */
albumsRouter.get('/', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const albums = await listAlbums(db, auth.owner);

    return c.json({ data: albums });
  } catch (error) {
    console.error('List albums error:', error);
    return internalError(c);
  }
});

/**
 * POST /albums - Create album
 */
albumsRouter.post('/', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const body = await parseJsonBody<CreateAlbumRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    const validation = validateRequired(body, ['album', 'title']);
    if (!validation.valid) {
      return badRequest(c, 'Missing required fields', { missing: validation.missing });
    }

    // Ensure user exists before creating album
    await ensureUser(db, auth.owner, auth.email);

    const album = await createAlbum(db, auth.owner, body);

    return c.json(album, 201);
  } catch (error) {
    if (error instanceof Error && error.message === 'Album already exists') {
      return conflict(c, 'Album already exists');
    }

    console.error('Create album error:', error);
    return internalError(c);
  }
});

/**
 * GET /albums/:album - Get album details
 */
albumsRouter.get('/:album', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const albumSlug = c.req.param('album');

    const album = await getAlbum(db, auth.owner, albumSlug);

    if (!album) {
      return notFound(c, 'Album not found');
    }

    return c.json(album);
  } catch (error) {
    console.error('Get album error:', error);
    return internalError(c);
  }
});

/**
 * PATCH /albums/:album - Update album
 */
albumsRouter.patch('/:album', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const albumSlug = c.req.param('album');

    const body = await parseJsonBody<UpdateAlbumRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    const album = await updateAlbum(db, auth.owner, albumSlug, body);

    if (!album) {
      return notFound(c, 'Album not found');
    }

    return c.json(album);
  } catch (error) {
    console.error('Update album error:', error);
    return internalError(c);
  }
});

/**
 * DELETE /albums/:album - Delete album
 */
albumsRouter.delete('/:album', requireScopes('delete'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const albumSlug = c.req.param('album');

    const deleted = await deleteAlbum(db, auth.owner, albumSlug);

    if (!deleted) {
      return notFound(c, 'Album not found');
    }

    return c.body(null, 204);
  } catch (error) {
    if (error instanceof Error && error.message === 'Cannot delete default album') {
      return badRequest(c, 'Cannot delete default album');
    }

    console.error('Delete album error:', error);
    return internalError(c);
  }
});
