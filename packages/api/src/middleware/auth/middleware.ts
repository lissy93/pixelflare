import { createMiddleware } from 'hono/factory';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { unauthorized } from '@/lib/errors';
import { createLogger } from '@/lib/logger';
import { ensureUserExists } from '@/services/users';
import { createAuthContext } from './common';
import { extractOwnerFromClaims } from './owner-generation/cloudflare';
import { verifyApiKey } from './strategies/api-key';
import { authenticateWithAuthJS } from './strategies/authjs';
import { extractJwtFromRequest, authenticateWithJwt } from './strategies/cloudflare-access';
import { checkMockAuth } from './strategies/mock';
import { getAuthMode, isAuthDisabled, createNoAuthContext } from './strategies/no-auth';
import type { AuthContext } from './types';

export async function tryAuthenticate(c: {
  req: { header: (name: string) => string | undefined; raw: Request };
  env: Env;
}): Promise<AuthContext | null> {
  const authMode = getAuthMode(c.env);

  if (authMode === 'none') {
    return createNoAuthContext(c);
  }

  const mockAuth = checkMockAuth(c);
  if (mockAuth) return mockAuth;

  const authHeader = c.req.header('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const clientIp =
      c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for')?.split(',')[0];
    const apiKeyResult = await verifyApiKey(token, c.env, clientIp);
    if (apiKeyResult) {
      return createAuthContext(apiKeyResult.owner, '', true, apiKeyResult.scopes);
    }

    if (authMode === 'authjs') {
      return null;
    }

    return authenticateWithJwt(token, c.env, extractOwnerFromClaims);
  }

  if (authMode === 'authjs') {
    return authenticateWithAuthJS(c);
  }

  const jwt = extractJwtFromRequest(c);
  return jwt ? authenticateWithJwt(jwt, c.env, extractOwnerFromClaims) : null;
}

export const authMiddleware = createMiddleware<{ Bindings: Env; Variables: { auth: AuthContext } }>(
  async (c, next) => {
    const authContext = await tryAuthenticate(c);

    if (!authContext) {
      return unauthorized(c, 'Missing authentication');
    }

    if (!isAuthDisabled(c.env)) {
      const db = getDb(c.env.DB);
      const logger = createLogger({ operation: 'authMiddleware' });
      const displayName = authContext.email?.split('@')[0] || authContext.owner;

      ensureUserExists(db, authContext.owner, authContext.email || '', displayName).catch((error) =>
        logger.warn('Failed to ensure user exists', { owner: authContext.owner, error })
      );
    }

    c.set('auth', authContext);
    return next();
  }
);

// Scopes only restrict API keys, sessions get full access
export function hasScopes(auth: AuthContext, ...requiredScopes: string[]): boolean {
  return !auth.isApiKey || requiredScopes.every((scope) => auth.scopes?.includes(scope));
}

export function requireScopes(...requiredScopes: string[]) {
  return createMiddleware<{ Bindings: Env; Variables: { auth: AuthContext } }>(async (c, next) => {
    const auth = c.get('auth');
    if (!auth) return unauthorized(c);

    if (!hasScopes(auth, ...requiredScopes)) {
      return c.json(
        {
          code: 'FORBIDDEN',
          message: 'Insufficient permissions',
          details: { required_scopes: requiredScopes },
        },
        403
      );
    }

    return next();
  });
}
