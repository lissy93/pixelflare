/**
 * Tests for the MCP endpoint, with a stub dispatch standing in for the REST app
 */

import {
  CLIENT_CAPABILITIES_META_KEY,
  CLIENT_INFO_META_KEY,
  PROTOCOL_VERSION_META_KEY,
} from '@modelcontextprotocol/server';
import { Hono } from 'hono';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { createMockAuth, createMockEnv } from '@/__tests__/utils/test-helpers';
import { createMcpRouter } from '@/routes/mcp';

const mockTryAuthenticate = vi.fn();

vi.mock('@/middleware/auth', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  tryAuthenticate: (...args: unknown[]) => mockTryAuthenticate(...args),
}));

const MODERN = '2026-07-28';
const LEGACY = '2025-06-18';
const apiKey = (scopes = ['read', 'write', 'delete']) => createMockAuth({ isApiKey: true, scopes });

const dispatch = vi.fn((_req: Request) => Promise.resolve(Response.json({ data: [] })));
const app = new Hono<{ Bindings: Env }>();
app.route(
  '/v1/mcp',
  createMcpRouter((req) => dispatch(req))
);
const env = createMockEnv();

let nextId = 1;

function post(body: unknown, headers: Record<string, string> = {}) {
  return app.request(
    '/v1/mcp',
    {
      method: 'POST',
      headers: {
        authorization: 'Bearer pxf_test',
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        ...headers,
      },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    },
    env
  );
}

const legacy = (method: string, params: object = {}) =>
  post({ jsonrpc: '2.0', id: nextId++, method, params }, { 'mcp-protocol-version': LEGACY });

const modern = (method: string, params: object = {}, name?: string) =>
  post(
    {
      jsonrpc: '2.0',
      id: nextId++,
      method,
      params: {
        ...params,
        _meta: {
          [PROTOCOL_VERSION_META_KEY]: MODERN,
          [CLIENT_CAPABILITIES_META_KEY]: {},
          [CLIENT_INFO_META_KEY]: { name: 'test', version: '1.0.0' },
        },
      },
    },
    {
      'mcp-protocol-version': MODERN,
      'mcp-method': method,
      ...(name ? { 'mcp-name': name } : {}),
    }
  );

// Legacy clients may get a single-event SSE stream rather than plain JSON
async function rpc(res: Response) {
  const body = await res.text();
  const data = res.headers.get('content-type')?.includes('text/event-stream')
    ? body
        .split('\n')
        .find((line) => line.startsWith('data:'))
        ?.slice(5)
    : body;
  return JSON.parse(data ?? 'null') as {
    result?: Record<string, unknown> & { tools?: { name: string }[] };
    error?: { code: number; message: string };
  };
}

const toolNames = async (res: Response) =>
  ((await rpc(res)).result?.tools ?? []).map((tool) => tool.name);

describe('MCP endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTryAuthenticate.mockResolvedValue(apiKey());
  });

  describe('auth', () => {
    it('gives a 401 with a Bearer challenge when there is no auth', async () => {
      mockTryAuthenticate.mockResolvedValue(null);
      const res = await modern('tools/list');

      expect(res.status).toBe(401);
      expect(res.headers.get('www-authenticate')).toBe('Bearer realm="pixelflare"');
      expect(await res.json()).toMatchObject({ code: 'UNAUTHORIZED' });
    });

    it('rejects session auth, so cookies cannot drive tools', async () => {
      mockTryAuthenticate.mockResolvedValue(createMockAuth({ isApiKey: false }));
      expect((await modern('tools/list')).status).toBe(401);
    });

    it('accepts any caller when auth is disabled (dev only)', async () => {
      mockTryAuthenticate.mockResolvedValue(createMockAuth({ isApiKey: false }));
      const res = await app.request('/v1/mcp', { method: 'GET' }, { ...env, AUTH_MODE: 'none' });
      expect(res.status).toBe(405);
    });
  });

  describe('protocol', () => {
    it('serves a legacy initialize, then tools/list', async () => {
      const init = await rpc(
        await legacy('initialize', {
          protocolVersion: LEGACY,
          capabilities: {},
          clientInfo: { name: 'test', version: '1.0.0' },
        })
      );
      expect(init.result).toMatchObject({
        protocolVersion: LEGACY,
        serverInfo: {
          name: 'pixelflare',
          title: 'Pixelflare',
          icons: [
            {
              src: 'https://pixelflare.cc/logo.png',
              mimeType: 'image/png',
            },
          ],
        },
        capabilities: { tools: {} },
      });
      expect(init.result?.instructions).toContain('create_image');

      expect(await toolNames(await legacy('tools/list'))).toContain('list_images');
    });

    it('serves a modern server/discover, then tools/list, without logging noise', async () => {
      const warn = vi.spyOn(console, 'warn');
      const discover = await rpc(await modern('server/discover'));
      expect(discover.result).toMatchObject({
        supportedVersions: [MODERN],
        capabilities: { tools: { listChanged: false } },
        _meta: { 'io.modelcontextprotocol/serverInfo': { name: 'pixelflare' } },
      });
      expect(warn).not.toHaveBeenCalled();

      const list = await rpc(await modern('tools/list'));
      expect(list.result?.tools).toHaveLength(10);
      expect(list.result?.tools?.[0]).toMatchObject({
        name: 'list_images',
        annotations: { readOnlyHint: true },
        inputSchema: { type: 'object' },
      });
    });

    it('only lists the tools a read-only key can use', async () => {
      mockTryAuthenticate.mockResolvedValue(apiKey(['read']));
      expect(await toolNames(await modern('tools/list'))).toEqual([
        'list_images',
        'get_image',
        'list_albums',
        'list_tags',
        'get_usage',
      ]);
    });

    it('closes a subscriptions/listen stream straight away', async () => {
      const res = await modern('subscriptions/listen', {
        notifications: { toolsListChanged: true },
      });
      const events = (await res.text()).match(/^data:/gm);
      expect(events).toHaveLength(2); // ack + complete
    });

    it('answers GET with 405', async () => {
      const res = await app.request('/v1/mcp', { method: 'GET' }, env);
      expect(res.status).toBe(405);
    });

    it('answers a non-JSON body with 415', async () => {
      const res = await post('hello', { 'content-type': 'text/plain' });
      expect(res.status).toBe(415);
    });

    it('answers an oversized body with 413', async () => {
      const res = await modern('tools/list', { padding: 'x'.repeat(70 * 1024) });
      expect(res.status).toBe(413);
    });
  });

  describe('tools/call', () => {
    it('dispatches the matching REST request and returns its JSON', async () => {
      dispatch.mockResolvedValueOnce(Response.json({ id: 'img_1', alt: 'Hi' }));
      const res = await modern(
        'tools/call',
        { name: 'update_image', arguments: { id: 'img_1', alt: 'Hi' } },
        'update_image'
      );

      const req = dispatch.mock.calls[0][0];
      expect(req.method).toBe('PATCH');
      expect(new URL(req.url).pathname).toBe('/v1/images/img_1');
      expect(req.headers.get('authorization')).toBe('Bearer pxf_test');
      expect(await req.json()).toEqual({ alt: 'Hi' });
      expect((await rpc(res)).result).toMatchObject({
        structuredContent: { id: 'img_1', alt: 'Hi' },
      });
    });

    it('wraps array responses in an object for legacy clients', async () => {
      const images = [{ id: 'a' }, { id: 'b' }];
      dispatch.mockResolvedValueOnce(Response.json(images));
      const res = await legacy('tools/call', { name: 'get_image', arguments: { id: 'a,b' } });

      expect((await rpc(res)).result?.structuredContent).toEqual({ result: images });
    });

    it('returns REST errors as isError results', async () => {
      dispatch.mockResolvedValueOnce(
        Response.json({ code: 'NOT_FOUND', message: 'Image not found' }, { status: 404 })
      );
      const res = await modern(
        'tools/call',
        { name: 'get_image', arguments: { id: 'x' } },
        'get_image'
      );

      expect((await rpc(res)).result).toMatchObject({
        isError: true,
        content: [{ type: 'text', text: 'NOT_FOUND: Image not found' }],
      });
    });

    it('rejects arguments that fail the schema without dispatching', async () => {
      const res = await modern(
        'tools/call',
        { name: 'create_image', arguments: { filename: 'a.jpg' } },
        'create_image'
      );

      expect((await rpc(res)).result).toMatchObject({ isError: true });
      expect(dispatch).not.toHaveBeenCalled();
    });

    it('does not expose tools outside the key scopes', async () => {
      mockTryAuthenticate.mockResolvedValue(apiKey(['read']));
      const res = await modern(
        'tools/call',
        { name: 'delete_image', arguments: { id: 'img_1' } },
        'delete_image'
      );

      const { result, error } = await rpc(res);
      expect(result?.isError ?? error).toBeTruthy();
      expect(dispatch).not.toHaveBeenCalled();
    });
  });
});
