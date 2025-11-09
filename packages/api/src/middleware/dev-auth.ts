/**
 * Development Authentication Bypass
 *
 * ONLY USE IN LOCAL DEVELOPMENT
 * This allows testing without Cloudflare Access
 */

import { createMiddleware } from 'hono/factory';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from './auth';

/**
 * Development auth middleware
 * Bypasses real auth and creates a test user
 */
export const devAuthMiddleware = createMiddleware<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>(async (c, next) => {
  // Only use in development
  const isDev = c.env.ENVIRONMENT === 'development' || !c.env.CF_ACCESS_AUD;

  if (!isDev) {
    return c.json({ error: 'Dev auth is disabled in production' }, 403);
  }

  // Create a fake auth context for testing
  c.set('auth', {
    owner: 'dev-user',
    email: 'dev@example.com',
    isApiKey: false,
  });

  return next();
});
