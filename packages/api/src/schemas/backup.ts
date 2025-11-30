/**
 * PixelFlare CDN - S3 Backup API Schemas
 *
 * OpenAPI route definitions and Zod schemas for S3 backup endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { ErrorResponseSchema } from './resources';

// ============================================================================
// Zod Validation Schemas
// ============================================================================

export const BackupConfigResourceSchema = z.object({
  enabled: z.boolean(),
  s3_endpoint: z.string().url(),
  s3_region: z.string().min(1),
  s3_bucket: z.string().min(1),
  s3_path_prefix: z.string(),
  s3_access_key_id: z.string(),
  last_tested_at: z.string().datetime().nullable(),
  test_status: z.enum(['success', 'failed']).nullable(),
  last_sync_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const CreateBackupConfigSchema = z.object({
  enabled: z.boolean(),
  s3_endpoint: z.string().url(),
  s3_region: z.string().min(1).max(50),
  s3_bucket: z.string().min(1).max(255),
  s3_path_prefix: z.string().max(500).optional(),
  s3_access_key_id: z.string().min(1).max(255),
  s3_secret_access_key: z.string().min(1).max(255),
});

export const UpdateBackupConfigSchema = z.object({
  enabled: z.boolean().optional(),
  s3_endpoint: z.string().url().optional(),
  s3_region: z.string().min(1).max(50).optional(),
  s3_bucket: z.string().min(1).max(255).optional(),
  s3_path_prefix: z.string().max(500).optional(),
  s3_access_key_id: z.string().min(1).max(255).optional(),
  s3_secret_access_key: z.string().min(1).max(255).optional(),
});

export const BackupTestResultSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  tested_at: z.string().datetime(),
});

export const BackupStatsResourceSchema = z.object({
  total_images: z.number().int().min(0),
  pending: z.number().int().min(0),
  syncing: z.number().int().min(0),
  synced: z.number().int().min(0),
  failed: z.number().int().min(0),
  last_sync_at: z.string().datetime().nullable(),
});

// ============================================================================
// OpenAPI Route Definitions
// ============================================================================

/**
 * GET /backup/config - Get backup configuration
 */
export const getBackupConfigRoute = createRoute({
  method: 'get',
  path: '/config',
  tags: ['Backup'],
  summary: 'Get S3 backup configuration',
  description: 'Retrieve the current S3 backup configuration for the authenticated user',
  responses: {
    200: {
      description: 'Backup configuration retrieved successfully',
      content: {
        'application/json': {
          schema: BackupConfigResourceSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    404: {
      description: 'Backup configuration not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

/**
 * POST /backup/config - Create or update backup configuration
 */
export const upsertBackupConfigRoute = createRoute({
  method: 'post',
  path: '/config',
  tags: ['Backup'],
  summary: 'Create or update S3 backup configuration',
  description: 'Configure S3-compatible storage for automated image backups',
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateBackupConfigSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Backup configuration updated successfully',
      content: {
        'application/json': {
          schema: BackupConfigResourceSchema,
        },
      },
    },
    201: {
      description: 'Backup configuration created successfully',
      content: {
        'application/json': {
          schema: BackupConfigResourceSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    400: {
      description: 'Invalid request body',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

/**
 * PATCH /backup/config - Partially update backup configuration
 */
export const updateBackupConfigRoute = createRoute({
  method: 'patch',
  path: '/config',
  tags: ['Backup'],
  summary: 'Update S3 backup configuration',
  description: 'Partially update S3 backup configuration fields',
  request: {
    body: {
      content: {
        'application/json': {
          schema: UpdateBackupConfigSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Backup configuration updated successfully',
      content: {
        'application/json': {
          schema: BackupConfigResourceSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    404: {
      description: 'Backup configuration not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

/**
 * DELETE /backup/config - Delete backup configuration
 */
export const deleteBackupConfigRoute = createRoute({
  method: 'delete',
  path: '/config',
  tags: ['Backup'],
  summary: 'Delete S3 backup configuration',
  description: 'Remove S3 backup configuration and encrypted credentials',
  responses: {
    204: {
      description: 'Backup configuration deleted successfully',
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    404: {
      description: 'Backup configuration not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

/**
 * POST /backup/test - Test S3 connection
 */
export const testBackupConnectionRoute = createRoute({
  method: 'post',
  path: '/test',
  tags: ['Backup'],
  summary: 'Test S3 connection',
  description: 'Validate S3 credentials and bucket access',
  responses: {
    200: {
      description: 'Connection test completed',
      content: {
        'application/json': {
          schema: BackupTestResultSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    404: {
      description: 'Backup configuration not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

/**
 * POST /backup/sync - Trigger manual sync
 */
export const triggerBackupSyncRoute = createRoute({
  method: 'post',
  path: '/sync',
  tags: ['Backup'],
  summary: 'Trigger backup sync',
  description: 'Manually trigger backup sync for pending images',
  responses: {
    202: {
      description: 'Backup sync queued successfully',
      content: {
        'application/json': {
          schema: z.object({
            message: z.string(),
            queued: z.number().int(),
          }),
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    404: {
      description: 'Backup configuration not found or disabled',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

/**
 * GET /backup/stats - Get backup statistics
 */
export const getBackupStatsRoute = createRoute({
  method: 'get',
  path: '/stats',
  tags: ['Backup'],
  summary: 'Get backup statistics',
  description: 'Retrieve backup sync statistics and status counts',
  responses: {
    200: {
      description: 'Backup statistics retrieved successfully',
      content: {
        'application/json': {
          schema: BackupStatsResourceSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});
