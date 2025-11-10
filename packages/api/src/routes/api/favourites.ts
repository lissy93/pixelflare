/**
 * PixelFlare CDN - Favourites API Router
 *
 * Favourites management endpoints
 */

import { Hono } from 'hono';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from '@/middleware/auth';
import { requireScopes } from '@/middleware/auth';
import { getDb } from '@/lib/db';
import { addFavourite, removeFavourite } from '@/services/favourites';
import { getImage, listImages } from '@/services/images';
import { NotFoundError } from '@/lib/errors';

export const favouritesRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * POST /images/:id/favourite - Add image to favourites
 */
favouritesRouter.post('/images/:id/favourite', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const imageId = c.req.param('id');
  const db = getDb(c.env.DB);

  // Verify image exists and belongs to user
  const image = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);
  if (!image) {
    throw new NotFoundError('Image not found');
  }

  await addFavourite(db, auth.owner, imageId);

  return c.json({ message: 'Added to favourites' }, 200);
});

/**
 * DELETE /images/:id/favourite - Remove image from favourites
 */
favouritesRouter.delete('/images/:id/favourite', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const imageId = c.req.param('id');
  const db = getDb(c.env.DB);

  await removeFavourite(db, auth.owner, imageId);

  return c.json({ message: 'Removed from favourites' }, 200);
});

/**
 * GET /favourites - List favourited images
 */
favouritesRouter.get('/favourites', requireScopes('read'), async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const limitParam = c.req.query('limit');
  const cursorParam = c.req.query('cursor');
  const limit = limitParam ? Math.min(parseInt(limitParam, 10), 100) : 50;

  const result = await listImages(db, auth.owner, {
    limit,
    cursor: cursorParam,
    is_favourited: true
  }, c.env.CDN_PUBLIC_HOST);

  return c.json(result);
});
