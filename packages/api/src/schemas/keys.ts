/**
 * Pixelflare CDN - API Keys Route Schemas
 *
 * OpenAPI route definitions for API key management endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { ErrorResponses } from './resources';
import { ApiKeyResourceSchema } from '@/lib/openapi-schemas';
import { schemas } from '@/schemas/validation';

// ====================================================================================
// GET /v1/keys - List API keys
// ====================================================================================

export const listKeysRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['API Keys'],
  summary: 'List all API keys',
  description:
    'Returns a list of all API keys for the authenticated user. The key values are not returned (only shown on creation). Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      description: 'List of API keys retrieved successfully',
      content: {
        'application/json': {
          schema: z.object({
            data: z.array(ApiKeyResourceSchema),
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
// POST /v1/keys - Create API key
// ====================================================================================

export const createKeyRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['API Keys'],
  summary: 'Create a new API key',
  description:
    'Creates a new API key with specified scopes and optional expiration. The key value is only returned once on creation - store it securely! Returns 400 for validation errors or 401 if unauthorized.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: schemas.createApiKey,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'API key created successfully',
      content: {
        'application/json': {
          schema: ApiKeyResourceSchema,
        },
      },
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// DELETE /v1/keys/:keyId - Revoke API key
// ====================================================================================

export const revokeKeyRoute = createRoute({
  method: 'delete',
  path: '/{keyId}',
  tags: ['API Keys'],
  summary: 'Revoke an API key',
  description:
    'Permanently revokes an API key. The key will no longer be able to authenticate. Returns 401 if unauthorized or 404 if key not found.',
  security: [{ Bearer: ['delete'] }],
  request: {
    params: z.object({
      keyId: z.string().openapi({
        param: {
          name: 'keyId',
          in: 'path',
        },
        example: 'key_abc123',
        description: 'API key ID',
      }),
    }),
  },
  responses: {
    204: {
      description: 'API key revoked successfully',
    },
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});
