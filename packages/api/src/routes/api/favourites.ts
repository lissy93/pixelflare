/**
 * PixelFlare CDN - Favourites API Router
 *
 * Favourites management endpoints with OpenAPI documentation
 */

import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { NotFoundError } from '@/lib/errors';
import { PaginatedImagesSchema } from '@/lib/openapi-schemas';
import { schemas } from '@/lib/validation';
import { validationHook } from '@/lib/validation-hook';
import type { AuthContext } from '@/middleware/auth';
import { requireScopes } from '@/middleware/auth';
import { addFavourite, removeFavourite } from '@/services/favourites';
import { getImage, listImages } from '@/services/images';

export const favouritesRouter = new OpenAPIHono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>({
  defaultHook: validationHook,
});

// Apply read scope requirement to GET routes
favouritesRouter.use('/favourites', requireScopes('read'));

// Apply write scope requirement to mutating routes
favouritesRouter.use(async (c, next) => {
  const method = c.req.method;
  if (method === 'POST' || method === 'DELETE') {
    return requireScopes('write')(c, next);
  }
  await next();
});

/**
 * POST /images/:id/favourite - Add image to favourites
 */
const addFavouriteRoute = createRoute({
  method: 'post',
  path: '/images/{id}/favourite',
  tags: ['Favourites'],
  summary: 'Add image to favourites',
  description:
    'Marks an image as favourited. Returns 401 if unauthorized or 404 if image not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        param: {
          name: 'id',
          in: 'path',
        },
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Image added to favourites successfully',
      content: {
        'application/json': {
          schema: z.object({
            message: z.string().openapi({
              example: 'Added to favourites',
            }),
          }),
        },
      },
    },
  },
});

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
const removeFavouriteRoute = createRoute({
  method: 'delete',
  path: '/images/{id}/favourite',
  tags: ['Favourites'],
  summary: 'Remove image from favourites',
  description: 'Removes the favourite mark from an image. Returns 401 if unauthorized.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        param: {
          name: 'id',
          in: 'path',
        },
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Image removed from favourites successfully',
      content: {
        'application/json': {
          schema: z.object({
            message: z.string().openapi({
              example: 'Removed from favourites',
            }),
          }),
        },
      },
    },
  },
});

favouritesRouter.openapi(removeFavouriteRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  await removeFavourite(db, auth.owner, imageId);

  return c.json({ message: 'Removed from favourites' }, 200);
});

/**
 * GET /favourites - List favourited images
 */
const listFavouritesRoute = createRoute({
  method: 'get',
  path: '/favourites',
  tags: ['Favourites'],
  summary: 'List favourited images',
  description:
    'Returns a paginated list of all favourited images for the authenticated user. Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  request: {
    query: schemas.pagination,
  },
  responses: {
    200: {
      description: 'Favourited images retrieved successfully',
      content: {
        'application/json': {
          schema: PaginatedImagesSchema,
        },
      },
    },
  },
});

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
