/**
 * Pixelflare CDN - Tags API Route Schemas
 *
 * OpenAPI route definitions for tag endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { TagResourceSchema, ErrorResponses } from './resources';
import { schemas } from './validation';

// ====================================================================================
// GET /v1/tags - List tags
// ====================================================================================

export const listTagsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Tags'],
  summary: 'List all tags',
  description:
    'Returns a list of all tags for the authenticated user, sorted by usage count (descending). Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      description: 'List of tags retrieved successfully',
      content: {
        'application/json': {
          schema: z.object({
            data: z.array(TagResourceSchema),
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
// POST /v1/tags - Create a new tag
// ====================================================================================

export const createTagRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Tags'],
  summary: 'Create a new tag',
  description:
    'Creates a new tag for organizing images. Tag names are automatically normalized to lowercase slugs. Returns 400 for validation errors, 401 if unauthorized, or 409 if tag already exists.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: schemas.createTag,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Tag created successfully',
      content: {
        'application/json': {
          schema: TagResourceSchema,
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
// GET /v1/tags/:tag - Get a specific tag
// ====================================================================================

export const getTagRoute = createRoute({
  method: 'get',
  path: '/{tag}',
  tags: ['Tags'],
  summary: 'Get tag details',
  description:
    'Returns details about a specific tag, including usage count. Returns 401 if unauthorized or 404 if tag not found.',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      tag: z.string().openapi({
        param: {
          name: 'tag',
          in: 'path',
        },
        example: 'nature',
        description: 'Tag slug',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Tag details retrieved successfully',
      content: {
        'application/json': {
          schema: TagResourceSchema,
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
// PATCH /v1/tags/:tag - Update a tag
// ====================================================================================

export const updateTagRoute = createRoute({
  method: 'patch',
  path: '/{tag}',
  tags: ['Tags'],
  summary: 'Update tag details',
  description:
    "Updates a tag's description or other metadata. The tag slug cannot be changed. Returns 400 for validation errors, 401 if unauthorized, or 404 if tag not found.",
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      tag: z.string().openapi({
        param: {
          name: 'tag',
          in: 'path',
        },
        example: 'nature',
        description: 'Tag slug',
      }),
    }),
    body: {
      content: {
        'application/json': {
          schema: schemas.updateTag,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Tag updated successfully',
      content: {
        'application/json': {
          schema: TagResourceSchema,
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
// DELETE /v1/tags/:tag - Delete a tag
// ====================================================================================

export const deleteTagRoute = createRoute({
  method: 'delete',
  path: '/{tag}',
  tags: ['Tags'],
  summary: 'Delete a tag',
  description:
    'Permanently deletes a tag. This does not delete the images associated with this tag, only the tag association. Returns 401 if unauthorized or 404 if tag not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      tag: z.string().openapi({
        param: {
          name: 'tag',
          in: 'path',
        },
        example: 'nature',
        description: 'Tag slug',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Tag deleted successfully',
      content: {
        'application/json': {
          schema: z.object({
            message: z.string().openapi({
              example: 'Tag deleted successfully',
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
