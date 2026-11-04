/**
 * Router Utilities
 *
 * Shared utilities for creating and configuring OpenAPI routers
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import type { MiddlewareHandler } from 'hono';
import type { ApiKeyScope, Env } from '@pixflare/shared/types';
import { getDb, type Database } from '@/lib/db';
import { validationHook } from '@/lib/validation-hook';
import type { AuthContext } from '@/middleware/auth';
import { requireScopes } from '@/middleware/auth';

// Re-export for convenience
export { requireScopes };

/**
 * Common router configuration type
 */
export type RouterContext = {
  Bindings: Env;
  Variables: { auth: AuthContext; db: Database };
};

/**
 * Create a new OpenAPI router with standard configuration
 * All routers use the same type signature and validation hook
 */
export function createRouter() {
  const router = new OpenAPIHono<RouterContext>({
    defaultHook: validationHook,
  });

  // Inject database into context to avoid repeated getDb() calls
  router.use('*', async (c, next) => {
    c.set('db', getDb(c.env.DB));
    await next();
  });

  return router;
}

export type ScopedMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

/**
 * Scope each HTTP method needs
 * Common pattern: GET = read, POST/PATCH = write, DELETE = delete
 */
export const METHOD_SCOPES: Record<ScopedMethod, ApiKeyScope> = {
  GET: 'read',
  POST: 'write',
  PATCH: 'write',
  DELETE: 'delete',
};

/**
 * Apply scope requirements based on HTTP method
 */
export function requireScopesByMethod(): MiddlewareHandler<RouterContext> {
  return async (c, next) => {
    const scope: ApiKeyScope | undefined = METHOD_SCOPES[c.req.method as ScopedMethod];
    if (!scope) return next();

    type AuthOnlyContext = { Bindings: Env; Variables: { auth: AuthContext } };
    return requireScopes(scope)(
      c as unknown as Parameters<MiddlewareHandler<AuthOnlyContext>>[0],
      next
    );
  };
}
