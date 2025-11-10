/**
 * PixelFlare CDN - API Keys Router
 *
 * API key management endpoints
 */

import { Hono } from 'hono';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from '@/middleware/auth';
import { getDb } from '@/lib/db';
import { listApiKeys, createApiKey, revokeApiKey } from '@/services/keys';
import { validateBody, schemas } from '@/lib/validation';
import { NotFoundError } from '@/lib/errors';

export const keysRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * GET /keys - List API keys
 */
keysRouter.get('/', async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const keys = await listApiKeys(db, auth.owner);

  return c.json({ data: keys });
});

/**
 * POST /keys - Create API key
 */
keysRouter.post('/', async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  // Validate request body
  const body = await validateBody(c, schemas.createApiKey);

  const key = await createApiKey(db, auth.owner, body, c.env.API_HASH_SECRET);

  return c.json(key, 201);
});

/**
 * DELETE /keys/:keyId - Revoke API key
 */
keysRouter.delete('/:keyId', async (c) => {
  const auth = c.get('auth');
  const keyId = c.req.param('keyId');
  const db = getDb(c.env.DB);

  const revoked = await revokeApiKey(db, auth.owner, keyId);

  if (!revoked) {
    throw new NotFoundError('API key not found');
  }

  return c.body(null, 204);
});
