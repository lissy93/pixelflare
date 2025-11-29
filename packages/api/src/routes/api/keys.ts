/**
 * PixelFlare CDN - API Keys Router
 *
 * API key management endpoints with OpenAPI documentation
 */

import { getDb } from '@/lib/db';
import { ForbiddenError, NotFoundError } from '@/lib/errors';
import { createRouter } from '@/lib/router';
import { listKeysRoute, createKeyRoute, revokeKeyRoute } from '@/schemas/keys';
import { listApiKeys, createApiKey, revokeApiKey } from '@/services/keys';

export const keysRouter = createRouter();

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
