/**
 * Pixelflare CDN - Profile API Route Schemas
 *
 * OpenAPI route definitions for user profile endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { ErrorResponses } from './resources';

// ====================================================================================
// Zod Schemas
// ====================================================================================

const ProfileResponseSchema = z.object({
  owner: z.string(),
  name: z.string().nullable(),
  profile_picture: z.string().nullable(),
  bio: z.string().nullable(),
  website: z.string().nullable(),
  github: z.string().nullable(),
  profile_visibility: z.enum(['public', 'private']),
});

const UpdateProfileRequestSchema = z.object({
  name: z.string().max(100).nullable().optional(),
  profile_picture: z.string().url().max(500).nullable().optional(),
  bio: z.string().max(256).nullable().optional(),
  website: z.string().url().max(500).nullable().optional(),
  github: z.string().max(100).nullable().optional(),
  profile_visibility: z.enum(['public', 'private']).nullable().optional(),
});

// ====================================================================================
// GET /v1/profile - Get current user's profile
// ====================================================================================

export const getProfileRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Configuration'],
  summary: 'Get user profile',
  description: "Returns the current user's public profile settings.",
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      description: 'Profile retrieved successfully',
      content: {
        'application/json': {
          schema: ProfileResponseSchema,
        },
      },
    },
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// PATCH /v1/profile - Update user profile
// ====================================================================================

export const updateProfileRoute = createRoute({
  method: 'patch',
  path: '/',
  tags: ['Configuration'],
  summary: 'Update user profile',
  description:
    "Partially update the current user's public profile. Only provided fields will be updated.",
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: UpdateProfileRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Profile updated successfully',
      content: {
        'application/json': {
          schema: ProfileResponseSchema,
        },
      },
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});
