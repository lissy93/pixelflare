/**
 * MCP server, built fresh for every request (stateless, plain JSON responses)
 * Registers only the tools the caller's API key has scopes for
 */

import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import {
  MCP_INSTRUCTIONS,
  MCP_MAX_BODY_BYTES,
  MCP_SERVER_INFO,
  MCP_SERVER_NAME,
} from '@pixflare/config';
import { ApiError } from '@/lib/errors';
import { createLogger } from '@/lib/logger';
import { hasScopes, type AuthContext } from '@/middleware/auth';
import { buildRequest, getTools, toolAnnotations, toolScope, toToolResult } from './tools';

export interface McpRequest {
  request: Request;
  auth: AuthContext;
  version: string;
  dispatch: (req: Request) => Promise<Response>;
}

const logger = createLogger({ operation: 'mcp' });

export function handleMcp({ request, auth, version, dispatch }: McpRequest): Promise<Response> {
  const tools = getTools().filter((tool) => hasScopes(auth, toolScope(tool)));

  const createServer = () => {
    const server = new McpServer(
      { name: MCP_SERVER_NAME, version, ...MCP_SERVER_INFO },
      // a key's tools never change, so listen streams close straight away
      { instructions: MCP_INSTRUCTIONS, capabilities: { tools: { listChanged: false } } }
    );
    for (const tool of tools) {
      const { name, description, inputSchema } = tool;
      server.registerTool(
        name,
        { description, inputSchema, annotations: toolAnnotations(tool) },
        async (args) => {
          try {
            return await toToolResult(await dispatch(buildRequest(tool, args, request)));
          } catch (error) {
            // the SDK turns the rethrow into an isError result, so only log real failures
            if (!(error instanceof ApiError)) {
              logger.error('MCP tool call failed', error, { tool: name });
            }
            throw error;
          }
        }
      );
    }
    return server;
  };

  // default 'auto' mode answers in plain JSON as tools never stream ('json' warns on every call)
  const handler = createMcpHandler(createServer, {
    legacy: 'stateless',
    maxRequestBodySize: MCP_MAX_BODY_BYTES,
  });
  return handler.fetch(request);
}
