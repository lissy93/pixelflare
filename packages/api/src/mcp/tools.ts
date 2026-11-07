/**
 * MCP tools, each a thin mapping onto one existing REST route
 *
 * Input schemas are built from the route's OpenAPI 3.1 definition, and calls are
 * dispatched as ordinary REST requests, so validation, scopes and errors stay in one place
 */

import {
  fromJsonSchema,
  type CallToolResult,
  type StandardSchemaWithJSON,
  type ToolAnnotations,
} from '@modelcontextprotocol/server';
import { openApiConfig } from '@/lib/api-docs-config';
import { ValidationError } from '@/lib/errors';
import { METHOD_SCOPES, type ScopedMethod } from '@/lib/router';
import { apiRouter } from '@/routes/api';

type JsonObject = Record<string, unknown>;

export interface McpTool {
  name: string;
  description: string;
  method: ScopedMethod;
  path: string;
  /** Fields hidden from the agent */
  omit?: string[];
  /** Fields the agent must send even though REST doesn't require them */
  required?: string[];
}

/** Tool names are a public API, keep them stable */
export const TOOLS: McpTool[] = [
  {
    name: 'list_images',
    method: 'GET',
    path: '/images',
    description:
      'List images, newest first. Filter by search text, album, tags or date range. Pass next_cursor back as cursor to get the next page.',
    // favourites are out of scope, and REST reads any value of these flags as true
    omit: ['is_favourited', 'include_metadata'],
  },
  {
    name: 'get_image',
    method: 'GET',
    path: '/images/{id}',
    description: 'Get one image by ID, with its CDN and variant URLs.',
  },
  {
    name: 'create_image',
    method: 'POST',
    path: '/images',
    description:
      'Create an image record and get a signed upload URL, plus a curl command to upload ' +
      'the file. The URL needs no API key, works once and expires after an hour.',
    omit: ['turnstile_token'],
    // without it the upload skips EXIF/GPS stripping
    required: ['content_type'],
  },
  {
    name: 'update_image',
    method: 'PATCH',
    path: '/images/{id}',
    description:
      "Update an image's alt text, tags, album, filename, license, visibility or expiry. Only the fields you pass change, and tags replaces the whole list.",
  },
  {
    name: 'delete_image',
    method: 'DELETE',
    path: '/images/{id}',
    description:
      'Soft-delete an image. It stops being served, and restore_image can bring it back.',
  },
  {
    name: 'restore_image',
    method: 'POST',
    path: '/images/{id}/restore',
    description: 'Restore an image removed with delete_image.',
  },
  {
    name: 'list_albums',
    method: 'GET',
    path: '/albums',
    description: 'List all albums, with their slugs, titles and image counts.',
  },
  {
    name: 'create_album',
    method: 'POST',
    path: '/albums',
    description: 'Create an album. The slug must be unique.',
  },
  {
    name: 'list_tags',
    method: 'GET',
    path: '/tags',
    description: 'List all tags with their image counts, most used first.',
  },
  {
    name: 'get_usage',
    method: 'GET',
    path: '/analytics/usage-limits',
    description: "Get the account's image count against its plan limit.",
  },
];

const ANNOTATIONS: Record<ScopedMethod, ToolAnnotations> = {
  GET: { readOnlyHint: true, openWorldHint: false },
  POST: { destructiveHint: false, openWorldHint: false },
  // not idempotent, as a relative expiry like 1day is recomputed from now on every call
  PATCH: { openWorldHint: false },
  DELETE: { destructiveHint: true, idempotentHint: true, openWorldHint: false },
};

export const toolScope = (tool: McpTool) => METHOD_SCOPES[tool.method];
export const toolAnnotations = (tool: McpTool) => ANNOTATIONS[tool.method];

interface Parameter {
  name: string;
  required?: boolean;
  schema: JsonObject;
}

interface Operation {
  parameters?: Parameter[];
  requestBody?: { content: Record<string, { schema: JsonObject } | undefined> };
}

export interface OpenApiDoc {
  paths?: Record<string, Partial<Record<string, Operation>> | undefined>;
}

const resolveRef = (doc: OpenApiDoc, pointer: string) =>
  pointer
    .slice(2)
    .split('/')
    // eslint-disable-next-line security/detect-object-injection -- walks our own generated spec
    .reduce<unknown>((node, key) => (node as JsonObject | undefined)?.[key], doc);

// Inline local $refs and drop OpenAPI's `example`, which isn't JSON Schema
function inline(doc: OpenApiDoc, node: unknown): unknown {
  if (Array.isArray(node)) return node.map((item) => inline(doc, item));
  if (!node || typeof node !== 'object') return node;

  const { $ref, example: _example, ...rest } = node as JsonObject;
  const target = typeof $ref === 'string' ? inline(doc, resolveRef(doc, $ref)) : undefined;
  const entries = Object.entries(rest).map(([key, value]) => [key, inline(doc, value)]);
  return { ...(target as JsonObject | undefined), ...Object.fromEntries(entries) };
}

/** One flat object schema: path and query params plus the JSON body's fields */
export function buildInputSchema(doc: OpenApiDoc, tool: McpTool): JsonObject {
  const operation = doc.paths?.[tool.path]?.[tool.method.toLowerCase()];
  if (!operation) throw new Error(`No ${tool.method} ${tool.path} route for ${tool.name}`);

  const body = inline(doc, operation.requestBody?.content['application/json']?.schema) as
    { properties?: JsonObject; required?: string[] } | undefined;
  const params = inline(doc, operation.parameters ?? []) as Parameter[];
  const visible = (key: string) => !tool.omit?.includes(key);

  const properties = [
    ...Object.entries(body?.properties ?? {}),
    ...params.map((param): [string, unknown] => [param.name, param.schema]),
  ].filter(([key]) => visible(key));
  const required = [
    ...(body?.required ?? []),
    ...params.filter((param) => param.required).map((param) => param.name),
    ...(tool.required ?? []),
  ].filter(visible);

  return {
    type: 'object',
    properties: Object.fromEntries(properties),
    required: [...new Set(required)],
    additionalProperties: false,
  };
}

type ToolWithSchema = McpTool & { inputSchema: StandardSchemaWithJSON<JsonObject, JsonObject> };
let tools: ToolWithSchema[] | undefined;

/** Built on first use, then cached for the isolate's lifetime */
export function getTools(): ToolWithSchema[] {
  if (!tools) {
    const doc = apiRouter.getOpenAPI31Document(openApiConfig) as OpenApiDoc;
    tools = TOOLS.map((tool) => ({
      ...tool,
      inputSchema: fromJsonSchema<JsonObject>(buildInputSchema(doc, tool)),
    }));
  }
  return tools;
}

/** Path params fill the template, the rest go in the query (GET/DELETE) or JSON body */
export function buildRequest(tool: McpTool, args: JsonObject, origin: Request): Request {
  const params = new Map(Object.entries(args).filter(([, value]) => value != null));

  const path = tool.path.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = encodeURIComponent(String(params.get(key)));
    // a bare dot segment would resolve to a different route
    if (value === '.' || value === '..') throw new ValidationError(`Invalid ${key}`);
    params.delete(key);
    return value;
  });

  const url = new URL(`/v1${path}`, origin.url);
  const headers = new Headers(origin.headers);
  headers.delete('content-length');
  headers.set('content-type', 'application/json');

  const hasBody = tool.method === 'POST' || tool.method === 'PATCH';
  if (!hasBody) {
    for (const [key, value] of params) {
      // REST coerces query booleans, so "false" would read as true
      if (value !== false) url.searchParams.set(key, String(value));
    }
  }

  return new Request(url, {
    method: tool.method,
    headers,
    body: hasBody ? JSON.stringify(Object.fromEntries(params)) : undefined,
  });
}

interface ApiError {
  code?: string;
  message?: string;
  details?: unknown;
}

// Errors come as { error: {...} } from the error handler, or bare from middleware
interface ApiBody extends ApiError {
  error?: ApiError;
  upload?: { upload_url?: unknown } | null;
}

const text = (value: string) => ({ type: 'text' as const, text: value });

// single quotes keep the url literal in sh and PowerShell alike
const uploadCommand = (url: string) => `Upload the file with: curl -sS -T <file> '${url}'`;

/** JSON becomes structured content (plus the same as text), errors become isError results */
export async function toToolResult(res: Response): Promise<CallToolResult> {
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await res.json<ApiBody | null>() : undefined;

  if (!res.ok) {
    const error = body?.error ?? body ?? {};
    const details = error.details ? `\n${JSON.stringify(error.details)}` : '';
    const message = `${error.code ?? `HTTP ${res.status}`}: ${error.message ?? 'Request failed'}`;
    return { isError: true, content: [text(message + details)] };
  }
  if (body === undefined) return { content: [text('ok')] };

  const content = [text(JSON.stringify(body))];
  const uploadUrl = body?.upload?.upload_url;
  if (typeof uploadUrl === 'string') content.push(text(uploadCommand(uploadUrl)));

  return { structuredContent: body, content };
}
