/**
 * PixelFlare CDN - API Keys Router
 *
 * API key management endpoints
 */

import { Hono } from 'hono';
import type { Env, CreateApiKeyRequest } from '@pixflare/shared/types';
import type { AuthContext } from '../../middleware/auth';
import { getDb } from '../../lib/db';
import { badRequest, notFound, parseJsonBody, validateRequired, internalError } from '../../utils/responses';
import { listApiKeys, createApiKey, revokeApiKey } from '../../services/keys';

export const keysRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * GET /keys - List API keys
 */
keysRouter.get('/', async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const keys = await listApiKeys(db, auth.owner);

    return c.json({ data: keys });
  } catch (error) {
    console.error('List keys error:', error);
    return internalError(c);
  }
});

/**
 * POST /keys - Create API key
 */
keysRouter.post('/', async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const body = await parseJsonBody<CreateApiKeyRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    const validation = validateRequired(body, ['scopes']);
    if (!validation.valid) {
      return badRequest(c, 'Missing required fields', { missing: validation.missing });
    }

    const key = await createApiKey(db, auth.owner, body, c.env.API_HASH_SECRET);

    return c.json(key, 201);
  } catch (error) {
    console.error('Create key error:', error);
    return internalError(c);
  }
});

/**
 * DELETE /keys/:keyId - Revoke API key
 */
keysRouter.delete('/:keyId', async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const keyId = c.req.param('keyId');

    const revoked = await revokeApiKey(db, auth.owner, keyId);

    if (!revoked) {
      return notFound(c, 'API key not found');
    }

    return c.body(null, 204);
  } catch (error) {
    console.error('Revoke key error:', error);
    return internalError(c);
  }
});
