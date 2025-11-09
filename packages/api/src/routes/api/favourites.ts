/**
 * PixelFlare CDN - Favourites API Router
 *
 * Favourites management endpoints
 */

import { Hono } from 'hono';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from '../../middleware/auth';
import { requireScopes } from '../../middleware/auth';
import { getDb } from '../../lib/db';
import { notFound, internalError } from '../../utils/responses';
import { addFavourite, removeFavourite } from '../../services/favourites';
import { getImage, listImages } from '../../services/images';

export const favouritesRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * POST /images/:id/favourite - Add image to favourites
 */
favouritesRouter.post('/images/:id/favourite', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    // Verify image exists and belongs to user
    const image = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);
    if (!image) {
      return notFound(c, 'Image not found');
    }

    await addFavourite(db, auth.owner, imageId);

    return c.json({ message: 'Added to favourites' }, 200);
  } catch (error) {
    console.error('Add favourite error:', error);
    return internalError(c);
  }
});

/**
 * DELETE /images/:id/favourite - Remove image from favourites
 */
favouritesRouter.delete('/images/:id/favourite', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    await removeFavourite(db, auth.owner, imageId);

    return c.json({ message: 'Removed from favourites' }, 200);
  } catch (error) {
    console.error('Remove favourite error:', error);
    return internalError(c);
  }
});

/**
 * GET /favourites - List favourited images
 */
favouritesRouter.get('/favourites', requireScopes('read'), async (c) => {
  try {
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
  } catch (error) {
    console.error('List favourites error:', error);
    return internalError(c);
  }
});
