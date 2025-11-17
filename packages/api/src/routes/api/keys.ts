/**
 * PixelFlare CDN - API Keys Router
 *
 * API key management endpoints with OpenAPI documentation
 */

import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { ForbiddenError, NotFoundError } from '@/lib/errors';
import { ApiKeyResourceSchema } from '@/lib/openapi-schemas';
import { schemas } from '@/lib/validation';
import { validationHook } from '@/lib/validation-hook';
import type { AuthContext } from '@/middleware/auth';
import { listApiKeys, createApiKey, revokeApiKey } from '@/services/keys';

export const keysRouter = new OpenAPIHono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>({
  defaultHook: validationHook,
});

// API keys cannot manage other API keys - only Access JWT auth can
keysRouter.use('*', async (c, next) => {
  const auth = c.get('auth');
  if (auth.isApiKey) {
    throw new ForbiddenError('API keys cannot manage other API keys');
  }
  await next();
});

/**
 * GET /keys - List API keys
 */
const listKeysRoute = createRoute({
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
  },
});

// @ts-expect-error - OpenAPIHono type inference issue with response type
keysRouter.openapi(listKeysRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const keys = await listApiKeys(db, auth.owner);

  return c.json({ data: keys });
});

/**
 * POST /keys - Create API key
 */
const createKeyRoute = createRoute({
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
  },
});

// @ts-expect-error - OpenAPIHono type inference issue with response type
keysRouter.openapi(createKeyRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  const key = await createApiKey(db, auth.owner, body, c.env.API_HASH_SECRET);

  return c.json(key, 201);
});

/**
 * DELETE /keys/:keyId - Revoke API key
 */
const revokeKeyRoute = createRoute({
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
  },
});

keysRouter.openapi(revokeKeyRoute, async (c) => {
  const auth = c.get('auth');
  const { keyId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const revoked = await revokeApiKey(db, auth.owner, keyId);

  if (!revoked) {
    throw new NotFoundError('API key not found');
  }

  return c.body(null, 204);
});
