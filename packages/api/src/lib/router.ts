/**
 * Router Utilities
 *
 * Shared utilities for creating and configuring OpenAPI routers
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import type { MiddlewareHandler } from 'hono';
import type { Env } from '@pixflare/shared/types';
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

/**
 * Apply scope requirements based on HTTP method
 * Common pattern: GET = read, POST/PATCH = write, DELETE = delete
 */
export function requireScopesByMethod(): MiddlewareHandler<RouterContext> {
  return async (c, next) => {
    const method = c.req.method;

    type AuthOnlyContext = { Bindings: Env; Variables: { auth: AuthContext } };

    if (method === 'GET') {
      return requireScopes('read')(
        c as unknown as Parameters<MiddlewareHandler<AuthOnlyContext>>[0],
        next
      );
    }
    if (method === 'POST' || method === 'PATCH') {
      return requireScopes('write')(
        c as unknown as Parameters<MiddlewareHandler<AuthOnlyContext>>[0],
        next
      );
    }
    if (method === 'DELETE') {
      return requireScopes('delete')(
        c as unknown as Parameters<MiddlewareHandler<AuthOnlyContext>>[0],
        next
      );
    }

    await next();
  };
}
