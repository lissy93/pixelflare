/**
 * Pixelflare CDN - Public Profile API Route Schemas
 *
 * OpenAPI route definitions for public (unauthenticated) profile endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import {
  AlbumResourceSchema,
  PaginatedImagesSchema,
  PaginatedAlbumsSchema,
  ErrorResponses,
} from './resources';
import { schemas } from './validation';

// ====================================================================================
// Zod Schemas
// ====================================================================================

const OwnerParamSchema = schemas.ownerParam.openapi({
  example: 'alice',
  description: 'User owner ID / username',
});

const AlbumSlugParamSchema = schemas.albumSlugParam.openapi({
  example: 'vacation-2024',
  description: 'Album slug',
});

const PublicProfileSchema = z.object({
  owner: z.string(),
  name: z.string().nullable(),
  profile_picture: z.string().nullable(),
  bio: z.string().nullable(),
  website: z.string().nullable(),
  github: z.string().nullable(),
  public_albums_count: z.number(),
  public_images_count: z.number(),
});

// ====================================================================================
// GET /public/users/:owner - Get public profile
// ====================================================================================

export const getPublicProfileRoute = createRoute({
  method: 'get',
  path: '/:owner',
  tags: ['Public Profiles'],
  summary: 'Get public user profile',
  description:
    "Returns a user's public profile information and statistics. No authentication required.",
  request: {
    params: z.object({
      owner: OwnerParamSchema,
    }),
  },
  responses: {
    200: {
      description: 'Public profile retrieved successfully',
      content: {
        'application/json': {
          schema: PublicProfileSchema,
        },
      },
    },
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /public/users/:owner/albums - List public albums
// ====================================================================================

export const listPublicAlbumsRoute = createRoute({
  method: 'get',
  path: '/:owner/albums',
  tags: ['Public Profiles'],
  summary: 'List public albums',
  description: 'Returns a paginated list of public albums for a user. No authentication required.',
  request: {
    params: z.object({
      owner: OwnerParamSchema,
    }),
    query: schemas.pagination,
  },
  responses: {
    200: {
      description: 'Public albums list retrieved successfully',
      content: {
        'application/json': {
          schema: PaginatedAlbumsSchema,
        },
      },
    },
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /public/users/:owner/albums/:slug - Get public album with images
// ====================================================================================

export const getPublicAlbumRoute = createRoute({
  method: 'get',
  path: '/:owner/albums/:slug',
  tags: ['Public Profiles'],
  summary: 'Get public album',
  description:
    'Returns a public album with its images (filtered to public and inherit permissions). No authentication required.',
  request: {
    params: z.object({
      owner: OwnerParamSchema,
      slug: AlbumSlugParamSchema,
    }),
    query: schemas.pagination,
  },
  responses: {
    200: {
      description: 'Public album with images retrieved successfully',
      content: {
        'application/json': {
          schema: z.object({
            album: AlbumResourceSchema,
            images: PaginatedImagesSchema,
          }),
        },
      },
    },
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /public/users/:owner/images - List public images
// ====================================================================================

export const listPublicImagesRoute = createRoute({
  method: 'get',
  path: '/:owner/images',
  tags: ['Public Profiles'],
  summary: 'List public images',
  description:
    'Returns paginated list of public images for a user (includes orphan images and images in private albums that are marked public). No authentication required.',
  request: {
    params: z.object({
      owner: OwnerParamSchema,
    }),
    query: schemas.pagination,
  },
  responses: {
    200: {
      description: 'Public images list retrieved successfully',
      content: {
        'application/json': {
          schema: PaginatedImagesSchema,
        },
      },
    },
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /public/users/:owner/albums/:slug/images/:filename - Get public image
// ====================================================================================

const FilenameParamSchema = z
  .string()
  .min(1, 'Filename cannot be empty')
  .max(255, 'Filename exceeds maximum length')
  .openapi({
    example: 'beach-sunset.jpg',
    description: 'Image filename',
  });

export const getPublicImageRoute = createRoute({
  method: 'get',
  path: '/:owner/albums/:slug/images/:filename',
  tags: ['Public Profiles'],
  summary: 'Get public image',
  description:
    'Returns a single public image with album context and navigation (prev/next images). Works regardless of album permission - only checks if the image itself is public. No authentication required.',
  request: {
    params: z.object({
      owner: OwnerParamSchema,
      slug: AlbumSlugParamSchema,
      filename: FilenameParamSchema,
    }),
  },
  responses: {
    200: {
      description: 'Public image retrieved successfully',
      content: {
        'application/json': {
          schema: z.object({
            image: z.any(),
            album: AlbumResourceSchema,
          }),
        },
      },
    },
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});
