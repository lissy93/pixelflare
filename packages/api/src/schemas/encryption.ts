/**
 * Pixelflare CDN - Encryption API Route Schemas
 *
 * OpenAPI route definitions for encryption endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { ErrorResponses } from './resources.js';

// ====================================================================================
// Zod Schemas
// ====================================================================================

const EncryptionStatusSchema = z.object({
  enabled: z.boolean(),
  tmk_version: z.number().nullable(),
  encrypted_count: z.number(),
});

const EnableEncryptionResponseSchema = z.object({
  enabled: z.boolean(),
  tmk_version: z.number(),
});

const RotateKeyResponseSchema = z.object({
  tmk_version: z.number(),
  rotated_at: z.string(),
});

const KeyBundleSchema = z.object({
  v: z.number(),
  owner: z.string(),
  kver: z.number(),
  kdf: z.object({
    name: z.string(),
    iterations: z.number(),
    hash: z.string(),
    salt: z.string(),
  }),
  alg: z.string(),
  iv: z.string(),
  wrapped_tmk: z.string(),
});

const ExportBundleRequestSchema = z.object({
  kver: z.number().optional(),
  passphrase: z.string().min(8),
});

// ====================================================================================
// Route Definitions
// ====================================================================================

/**
 * GET /encryption/status - Get encryption status
 */
export const getEncryptionStatusRoute = createRoute({
  method: 'get',
  path: '/status',
  tags: ['Encryption'],
  description: 'Get encryption status for the authenticated owner',
  responses: {
    200: {
      description: 'Encryption status retrieved successfully',
      content: {
        'application/json': {
          schema: EncryptionStatusSchema,
        },
      },
    },
    ...ErrorResponses,
  },
});

/**
 * POST /encryption/enable - Enable encryption
 */
export const enableEncryptionRoute = createRoute({
  method: 'post',
  path: '/enable',
  tags: ['Encryption'],
  description: 'Enable encryption by creating a TMK (Tenant Master Key) for the owner. Idempotent.',
  responses: {
    200: {
      description: 'Encryption enabled successfully (or already enabled)',
      content: {
        'application/json': {
          schema: EnableEncryptionResponseSchema,
        },
      },
    },
    503: {
      description: 'Encryption feature not configured',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
            code: z.string(),
          }),
        },
      },
    },
    401: ErrorResponses[401],
    500: ErrorResponses[500],
  },
});

/**
 * POST /encryption/rotate - Rotate TMK
 */
export const rotateEncryptionKeyRoute = createRoute({
  method: 'post',
  path: '/rotate',
  tags: ['Encryption'],
  description:
    'Rotate TMK to a new version. Old images continue working with their original key version.',
  responses: {
    200: {
      description: 'TMK rotated successfully',
      content: {
        'application/json': {
          schema: RotateKeyResponseSchema,
        },
      },
    },
    400: {
      description: 'Encryption not enabled or max version reached',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
          }),
        },
      },
    },
    401: ErrorResponses[401],
    500: ErrorResponses[500],
  },
});

/**
 * POST /encryption/bundle/export - Export key bundle
 */
export const exportKeyBundleRoute = createRoute({
  method: 'post',
  path: '/bundle/export',
  tags: ['Encryption'],
  description: 'Export a key bundle for offline decryption of backed-up images',
  request: {
    body: {
      required: true,
      content: {
        'application/json': {
          schema: ExportBundleRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Key bundle exported successfully',
      content: {
        'application/json': {
          schema: KeyBundleSchema,
        },
      },
    },
    400: {
      description: 'Invalid passphrase or encryption not enabled',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
          }),
        },
      },
    },
    401: ErrorResponses[401],
    500: ErrorResponses[500],
  },
});
