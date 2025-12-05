/**
 * PixelFlare CDN - Albums API Route Schemas
 *
 * OpenAPI route definitions for album endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { AlbumResourceSchema, ErrorResponses } from './resources';
import { schemas } from './validation';

// ====================================================================================
// GET /v1/albums - List albums
// ====================================================================================

export const listAlbumsRoute = createRoute({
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
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/albums - Create album
// ====================================================================================

export const createAlbumRoute = createRoute({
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
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    409: ErrorResponses[409],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /v1/albums/:album - Get album details
// ====================================================================================

export const getAlbumRoute = createRoute({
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
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// PATCH /v1/albums/:album - Update album
// ====================================================================================

export const updateAlbumRoute = createRoute({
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
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// DELETE /v1/albums/:album - Delete album
// ====================================================================================

export const deleteAlbumRoute = createRoute({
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
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});
