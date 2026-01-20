/**
 * Pixelflare CDN - Favourites API Router
 *
 * Favourites management endpoints with OpenAPI documentation
 */

import { getDb } from '@/lib/db';
import { NotFoundError } from '@/lib/errors';
import { createRouter, requireScopesByMethod, requireScopes } from '@/lib/router';
import { addFavouriteRoute, removeFavouriteRoute, listFavouritesRoute } from '@/schemas/favourites';
import { addFavourite, removeFavourite } from '@/services/favourites';
import { getImage, listImages } from '@/services/images';

export const favouritesRouter = createRouter();

// Apply scope requirements based on HTTP method
favouritesRouter.use('*', requireScopesByMethod());

// Override: removing a favourite should require 'write' not 'delete' (it's non-destructive)
favouritesRouter.delete('/images/:id/favourite', requireScopes('write'));

/**
 * POST /images/:id/favourite - Add image to favourites
 */

favouritesRouter.openapi(addFavouriteRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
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

favouritesRouter.openapi(removeFavouriteRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  // Verify image exists and belongs to user
  const image = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);
  if (!image) {
    throw new NotFoundError('Image not found');
  }

  await removeFavourite(db, auth.owner, imageId);

  return c.json({ message: 'Removed from favourites' }, 200);
});

/**
 * GET /favourites - List favourited images
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
favouritesRouter.openapi(listFavouritesRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const { limit, cursor } = c.req.valid('query');

  const result = await listImages(
    db,
    auth.owner,
    {
      limit,
      cursor,
      is_favourited: true,
    },
    c.env.CDN_PUBLIC_HOST
  );

  return c.json(result);
});
