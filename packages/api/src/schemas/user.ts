/**
 * Pixelflare CDN - User API Schemas
 *
 * OpenAPI schemas for user management endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';

// ============================================================================
// Bulk Delete Images
// ============================================================================

const BulkDeleteImagesRequestSchema = z.object({
  image_ids: z
    .array(
      z
        .string()
        .length(6)
        .regex(/^[a-zA-Z0-9]+$/)
    )
    .min(1, 'At least one image ID is required')
    .max(100, 'Cannot delete more than 100 images at once'),
});

const BulkDeleteImagesResponseSchema = z.object({
  deleted: z.number().describe('Number of images successfully deleted'),
  failed: z.array(z.string()).describe('Array of image IDs that failed to delete'),
});

export const bulkDeleteImagesRoute = createRoute({
  method: 'post',
  path: '/bulk-delete-images',
  tags: ['User'],
  summary: 'Bulk delete images',
  description:
    'Soft-delete multiple images at once (move to recycle bin). Maximum 100 images per request.',
  security: [{ Bearer: [] }, { APIKey: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: BulkDeleteImagesRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Bulk deletion completed',
      content: {
        'application/json': {
          schema: BulkDeleteImagesResponseSchema,
        },
      },
    },
    400: {
      description: 'Invalid request',
    },
    401: {
      description: 'Unauthorized',
    },
  },
});

// ============================================================================
// Delete Account
// ============================================================================

const DeleteAccountResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

export const deleteAccountRoute = createRoute({
  method: 'delete',
  path: '/account',
  tags: ['User'],
  summary: 'Delete user account',
  description:
    'Permanently delete the user account and all associated data. This action cannot be undone. Images are soft-deleted with 30-day retention.',
  security: [{ Bearer: [] }],
  responses: {
    200: {
      description: 'Account deleted successfully',
      content: {
        'application/json': {
          schema: DeleteAccountResponseSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
    },
    404: {
      description: 'User not found',
    },
  },
});
