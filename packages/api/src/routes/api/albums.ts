/**
 * PixelFlare CDN - Albums API Router
 *
 * Album management endpoints with OpenAPI documentation
 */

import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { NotFoundError } from '@/lib/errors';
import { AlbumResourceSchema } from '@/lib/openapi-schemas';
import { schemas } from '@/lib/validation';
import { validationHook } from '@/lib/validation-hook';
import type { AuthContext } from '@/middleware/auth';
import { requireScopes } from '@/middleware/auth';
import { listAlbums, createAlbum, getAlbum, updateAlbum, deleteAlbum } from '@/services/albums';
import { ensureUserExists } from '@/services/users';

export const albumsRouter = new OpenAPIHono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>({
  defaultHook: validationHook,
});

// Apply read scope requirement to GET routes
albumsRouter.use('/', requireScopes('read'));
albumsRouter.use('/:album', requireScopes('read'));

// Apply write/delete scope requirements to mutating routes
albumsRouter.use(async (c, next) => {
  const method = c.req.method;
  if (method === 'POST' || method === 'PATCH') {
    return requireScopes('write')(c, next);
  }
  if (method === 'DELETE') {
    return requireScopes('delete')(c, next);
  }
  await next();
});

/**
 * GET /albums - List albums
 */
const listAlbumsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Albums'],
  summary: 'List all albums',
  description:
    'Returns a list of all albums for the authenticated user. Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      description: 'List of albums retrieved successfully',
      content: {
        'application/json': {
          schema: z.object({
            data: z.array(AlbumResourceSchema),
          }),
        },
      },
    },
  },
});

albumsRouter.openapi(listAlbumsRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const albums = await listAlbums(db, auth.owner);

  return c.json({ data: albums });
});

/**
 * POST /albums - Create album
 */
const createAlbumRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Albums'],
  summary: 'Create a new album',
  description:
    'Creates a new album for organizing images. Album slugs must be unique and contain only lowercase letters, numbers, and hyphens. Returns 400 for validation errors, 401 if unauthorized, or 409 if album already exists.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: schemas.createAlbum,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Album created successfully',
      content: {
        'application/json': {
          schema: AlbumResourceSchema,
        },
      },
    },
  },
});

albumsRouter.openapi(createAlbumRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  // Ensure user exists before creating album
  await ensureUserExists(auth.owner, auth.email || '', auth.owner, db);

  // Create album (will throw ConflictError if already exists)
  const album = await createAlbum(db, auth.owner, body);

  return c.json(album, 201);
});

/**
 * GET /albums/:album - Get album details
 */
const getAlbumRoute = createRoute({
  method: 'get',
  path: '/{album}',
  tags: ['Albums'],
  summary: 'Get album details',
  description:
    'Returns details about a specific album, including image count. Returns 401 if unauthorized or 404 if album not found.',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      album: z.string().openapi({
        param: {
          name: 'album',
          in: 'path',
        },
        example: 'vacation-2024',
        description: 'Album slug',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Album details retrieved successfully',
      content: {
        'application/json': {
          schema: AlbumResourceSchema,
        },
      },
    },
  },
});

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
const updateAlbumRoute = createRoute({
  method: 'patch',
  path: '/{album}',
  tags: ['Albums'],
  summary: 'Update album details',
  description:
    "Updates an album's title or description. The album slug cannot be changed. Returns 400 for validation errors, 401 if unauthorized, or 404 if album not found.",
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      album: z.string().openapi({
        param: {
          name: 'album',
          in: 'path',
        },
        example: 'vacation-2024',
        description: 'Album slug',
      }),
    }),
    body: {
      content: {
        'application/json': {
          schema: schemas.updateAlbum,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Album updated successfully',
      content: {
        'application/json': {
          schema: AlbumResourceSchema,
        },
      },
    },
  },
});

albumsRouter.openapi(updateAlbumRoute, async (c) => {
  const auth = c.get('auth');
  const { album: albumSlug } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  const album = await updateAlbum(db, auth.owner, albumSlug, body);

  if (!album) {
    throw new NotFoundError('Album not found');
  }

  return c.json(album);
});

/**
 * DELETE /albums/:album - Delete album
 */
const deleteAlbumRoute = createRoute({
  method: 'delete',
  path: '/{album}',
  tags: ['Albums'],
  summary: 'Delete an album',
  description:
    'Permanently deletes an album. This does not delete the images in the album, they will be moved to the default "images" album. Returns 401 if unauthorized or 404 if album not found.',
  security: [{ Bearer: ['delete'] }],
  request: {
    params: z.object({
      album: z.string().openapi({
        param: {
          name: 'album',
          in: 'path',
        },
        example: 'vacation-2024',
        description: 'Album slug',
      }),
    }),
  },
  responses: {
    204: {
      description: 'Album deleted successfully',
    },
  },
});

albumsRouter.openapi(deleteAlbumRoute, async (c) => {
  const auth = c.get('auth');
  const { album: albumSlug } = c.req.valid('param');
  const db = getDb(c.env.DB);

  // Delete album (will throw appropriate errors)
  const deleted = await deleteAlbum(db, auth.owner, albumSlug);

  if (!deleted) {
    throw new NotFoundError('Album not found');
  }

  return c.body(null, 204);
});
