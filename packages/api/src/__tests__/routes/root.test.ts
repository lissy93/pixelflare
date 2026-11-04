/**
 * Tests for the API root info endpoint
 */

import { describe, it, expect } from 'vitest';
import { createMockEnv } from '@/__tests__/utils/test-helpers';
import { rootRouter } from '@/routes/root';

describe('GET /', () => {
  it.each([
    ['pixelflare.cc/api', 'https://pixelflare.cc/api/v1'],
    ['api.example.com', 'https://api.example.com/v1'],
    ['localhost:8787', 'http://localhost:8787/v1'],
  ])('builds API links from API_HOST %s', async (host, base) => {
    const res = await rootRouter.request('/', {}, { ...createMockEnv(), API_HOST: host });
    const body = await res.json<{
      about: { schema: string };
      links: { api_spec: string; mcp: string };
    }>();

    expect(body.about.schema).toBe(`${base}/openapi.json`);
    expect(body.links).toMatchObject({ api_spec: `${base}/docs`, mcp: `${base}/mcp` });
  });
});
