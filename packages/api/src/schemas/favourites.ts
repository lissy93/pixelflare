/**
 * Pixelflare CDN - Favourites API Route Schemas
 *
 * OpenAPI route definitions for favourites endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { PaginatedImagesSchema, ErrorResponses } from './resources';
import { schemas } from './validation';

// ====================================================================================
// POST /images/:id/favourite - Add image to favourites
// ====================================================================================

export const addFavouriteRoute = createRoute({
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
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// DELETE /images/:id/favourite - Remove image from favourites
// ====================================================================================

export const removeFavouriteRoute = createRoute({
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
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /favourites - List favourited images
// ====================================================================================

export const listFavouritesRoute = createRoute({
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
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});
