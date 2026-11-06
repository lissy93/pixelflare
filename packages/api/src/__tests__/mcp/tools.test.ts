/**
 * Tests for the MCP tool registry, checked against the real OpenAPI spec
 */

import { describe, it, expect } from 'vitest';
import { EXPIRATION_OPTIONS } from '@pixflare/config';
import { openApiConfig } from '@/lib/api-docs-config';
import {
  TOOLS,
  buildInputSchema,
  buildRequest,
  getTools,
  toToolResult,
  type McpTool,
  type OpenApiDoc,
} from '@/mcp/tools';
import { apiRouter } from '@/routes/api';

const doc = apiRouter.getOpenAPI31Document(openApiConfig) as OpenApiDoc;
const origin = new Request('https://api.example.com/v1/mcp', {
  method: 'POST',
  headers: {
    authorization: 'Bearer pxf_test',
    'cf-connecting-ip': '203.0.113.7',
    'content-length': '512',
    'content-type': 'application/json',
  },
});

const tool = (name: string): McpTool => {
  const found = TOOLS.find((t) => t.name === name);
  if (!found) throw new Error(`No tool ${name}`);
  return found;
};

const schemaOf = (name: string) =>
  buildInputSchema(doc, tool(name)) as {
    properties: Record<string, unknown>;
    required: string[];
  };

const json = (body: unknown, status = 200) => Response.json(body, { status });

describe('MCP tool schemas', () => {
  it('has unique tool names', () => {
    expect(new Set(TOOLS.map((t) => t.name)).size).toBe(TOOLS.length);
  });

  it.each(TOOLS)('$name maps to a route and gives a clean JSON Schema', (t) => {
    const schema = buildInputSchema(doc, t);
    const text = JSON.stringify(schema);

    expect(schema).toMatchObject({ type: 'object', additionalProperties: false });
    expect(text).not.toMatch(/"(\$ref|example|nullable)":/);
    expect(text).not.toMatch(/"exclusive(Minimum|Maximum)":(true|false)/);
    for (const key of t.omit ?? []) {
      expect(schema.properties).not.toHaveProperty(key);
    }
  });

  it.each(TOOLS)(
    '$name only uses path params, plus query for GET/DELETE or body for POST/PATCH',
    (t) => {
      const operation = doc.paths?.[t.path]?.[t.method.toLowerCase()] as {
        parameters?: { in: string }[];
        requestBody?: unknown;
      };
      const hasBody = t.method === 'POST' || t.method === 'PATCH';
      const allowed = hasBody ? ['path'] : ['path', 'query'];

      for (const param of operation.parameters ?? []) expect(allowed).toContain(param.in);
      if (!hasBody) expect(operation.requestBody).toBeUndefined();
    }
  );

  // agents only learn the valid presets from this enum
  it.each(['create_image', 'update_image'])('%s lists the expiration presets', (name) => {
    expect(schemaOf(name).properties.expiration).toMatchObject({
      type: 'string',
      enum: EXPIRATION_OPTIONS.map((opt) => opt.key),
    });
  });

  it('merges path params with the request body', () => {
    const schema = schemaOf('update_image');
    expect(schema.required).toEqual(['id']);
    expect(schema.properties).toHaveProperty('alt');
    expect(schema.properties).toHaveProperty('tags');
  });

  it('requires content_type on create_image and hides the turnstile token', () => {
    const schema = schemaOf('create_image');
    expect(schema.required).toEqual(expect.arrayContaining(['filename', 'content_type']));
    expect(schema.properties).not.toHaveProperty('turnstile_token');
  });

  it('keeps field descriptions from the route schemas', () => {
    expect(schemaOf('list_images').properties.search).toMatchObject({
      type: 'string',
      description: 'Search by filename, alt text, or tags',
    });
  });

  it('compiles every schema, caching the result', () => {
    const tools = getTools();
    expect(tools.map((t) => t.name)).toEqual(TOOLS.map((t) => t.name));
    expect(getTools()).toBe(tools);
  });
});

describe('buildRequest', () => {
  it('puts GET args in the query, dropping nulls and false flags', async () => {
    const req = buildRequest(
      tool('list_images'),
      { search: 'sunset beach', limit: 5, album: null, include_deleted: false },
      origin
    );

    expect(req.method).toBe('GET');
    expect(req.url).toBe('https://api.example.com/v1/images?search=sunset+beach&limit=5');
    expect(await req.text()).toBe('');
  });

  it('keeps true flags in the query', () => {
    const req = buildRequest(tool('list_images'), { include_deleted: true }, origin);
    expect(new URL(req.url).searchParams.get('include_deleted')).toBe('true');
  });

  it('encodes path params', () => {
    const req = buildRequest(tool('delete_image'), { id: 'a b/../c' }, origin);
    expect(req.method).toBe('DELETE');
    expect(new URL(req.url).pathname).toBe('/v1/images/a%20b%2F..%2Fc');
  });

  it.each(['.', '..'])('rejects %s as a path param', (id) => {
    expect(() => buildRequest(tool('get_image'), { id }, origin)).toThrow('Invalid id');
  });

  it('sends POST/PATCH args as a JSON body, minus path params', async () => {
    const req = buildRequest(tool('update_image'), { id: 'img_1', alt: 'Hi', tags: ['a'] }, origin);

    expect(req.method).toBe('PATCH');
    expect(new URL(req.url).pathname).toBe('/v1/images/img_1');
    expect(await req.json()).toEqual({ alt: 'Hi', tags: ['a'] });
  });

  it('forwards the caller headers, but not the outer content-length', () => {
    const req = buildRequest(tool('restore_image'), { id: 'img_1' }, origin);

    expect(req.headers.get('authorization')).toBe('Bearer pxf_test');
    expect(req.headers.get('cf-connecting-ip')).toBe('203.0.113.7');
    expect(req.headers.get('content-type')).toBe('application/json');
    expect(req.headers.get('content-length')).not.toBe('512');
  });
});

describe('toToolResult', () => {
  it('returns JSON as structured content and text', async () => {
    const body = { data: [{ tag: 'nature', count: 3 }] };
    expect(await toToolResult(json(body))).toEqual({
      structuredContent: body,
      content: [{ type: 'text', text: JSON.stringify(body) }],
    });
  });

  it('appends the upload command when there is an upload URL', async () => {
    const url = 'https://api.example.com/v1/upload/img_1?token=abc.123';
    const result = await toToolResult(json({ id: 'img_1', upload: { upload_url: url } }, 201));

    expect(result.content).toHaveLength(2);
    expect(result.content[1]).toEqual({
      type: 'text',
      text: `Upload the file with: curl -sS -T <file> '${url}'`,
    });
  });

  it('leaves out the upload command when upload is null', async () => {
    const result = await toToolResult(json({ id: 'img_1', upload: null }));
    expect(result.content).toHaveLength(1);
  });

  it('says ok for an empty success', async () => {
    expect(await toToolResult(new Response(null, { status: 204 }))).toEqual({
      content: [{ type: 'text', text: 'ok' }],
    });
  });

  it('formats error handler errors with their details', async () => {
    const details = [{ path: ['album'], message: 'Invalid', code: 'invalid_string' }];
    const res = json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: 'Bad input', details } },
      400
    );

    expect(await toToolResult(res)).toEqual({
      isError: true,
      content: [{ type: 'text', text: `VALIDATION_ERROR: Bad input\n${JSON.stringify(details)}` }],
    });
  });

  it('formats bare middleware errors', async () => {
    const res = json({ code: 'FORBIDDEN', message: 'Insufficient permissions' }, 403);
    expect((await toToolResult(res)).content).toEqual([
      { type: 'text', text: 'FORBIDDEN: Insufficient permissions' },
    ]);
  });

  it('falls back to the status for non-JSON errors', async () => {
    const result = await toToolResult(new Response('boom', { status: 502 }));
    expect(result).toEqual({
      isError: true,
      content: [{ type: 'text', text: 'HTTP 502: Request failed' }],
    });
  });
});
