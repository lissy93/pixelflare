import { createRoute, z } from '@hono/zod-openapi';
import { MCP_MAX_BODY_BYTES, MCP_PATH } from '@pixflare/config';
import { ErrorResponses } from './resources';

const jsonRpcId = z.union([z.string(), z.number()]);

// POST /v1/mcp - Model Context Protocol endpoint, for the agents
export const mcpRoute = createRoute({
  method: 'post',
  path: MCP_PATH,
  tags: ['MCP'],
  summary: 'MCP endpoint',
  description:
    'Model Context Protocol endpoint for AI assistants, over stateless Streamable HTTP. ' +
    'Requires an API key, and only lists the tools its scopes allow. ' +
    'Each tool call runs as the matching REST request. ' +
    'Returns 401 without an API key, 405 for anything but POST, 413 for ' +
    `bodies over ${MCP_MAX_BODY_BYTES / 1024} KB, or 415 for non - JSON bodies.`,
  security: [{ Bearer: [] }],
  request: {
    body: {
      required: true,
      content: {
        'application/json': {
          schema: z.object({
            jsonrpc: z.literal('2.0'),
            id: jsonRpcId.optional(),
            method: z.string().openapi({ example: 'tools/list' }),
            params: z.record(z.string(), z.unknown()).optional(),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      description: 'JSON-RPC response (older clients may get it as an SSE stream)',
      content: {
        'application/json': {
          schema: z.object({
            jsonrpc: z.literal('2.0'),
            id: jsonRpcId,
            result: z.record(z.string(), z.unknown()).optional(),
            error: z.object({ code: z.number(), message: z.string() }).optional(),
          }),
        },
      },
    },
    202: { description: 'Notification accepted' },
    401: ErrorResponses[401],
  },
});
