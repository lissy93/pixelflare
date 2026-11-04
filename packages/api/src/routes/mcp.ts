/**
 * MCP endpoint, lets AI assistants manage a user's library with an API key
 * Lives outside the /v1 router, as each tool call is an inner REST request that runs its middleware
 */

import { Hono, type Context } from 'hono';
import { MCP_SERVER_NAME } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getVersion } from '@/lib/env';
import { unauthorized } from '@/lib/errors';
import { tryAuthenticate } from '@/middleware/auth';
import { isAuthDisabled } from '@/middleware/auth/strategies/no-auth';

type McpContext = Context<{ Bindings: Env }>;
type Dispatch = (req: Request, c: McpContext) => Response | Promise<Response>;

export function createMcpRouter(dispatch: Dispatch) {
  const router = new Hono<{ Bindings: Env }>();

  // GET and DELETE reach the SDK too, which answers them with 405
  router.all('/', async (c) => {
    const auth = await tryAuthenticate(c);
    // API keys only, so a browser session can't be used to drive tools (no CSRF)
    if (!auth || !(auth.isApiKey || isAuthDisabled(c.env))) {
      c.header('WWW-Authenticate', `Bearer realm="${MCP_SERVER_NAME}"`);
      return unauthorized(c, 'An API key is required');
    }

    const { handleMcp } = await import('@/mcp/server');
    return handleMcp({
      request: c.req.raw,
      auth,
      version: getVersion(c.env),
      dispatch: async (req) => dispatch(req, c),
    });
  });

  return router;
}
