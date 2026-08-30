/**
 * Tests for status API routes
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { createMockEnv, createMockAuth } from '@/__tests__/utils/test-helpers';
import type { AuthContext } from '@/middleware/auth';
import { statusRouter } from '@/routes/api/status';

vi.mock('@/lib/db', () => ({ getDb: vi.fn(() => ({})) }));

vi.mock('@/lib/status', () => ({
  checkDependencyHealth: vi.fn().mockResolvedValue({ database: { ok: true } }),
  getOverallStatus: vi.fn(() => 'ok'),
  getFeatureFlags: vi.fn(() => ({})),
  getLatestMigration: vi.fn().mockResolvedValue('001_initial'),
  getResourceCounts: vi.fn().mockResolvedValue({ images: 0, albums: 0, users: 0 }),
  getScheduledJobsInfo: vi.fn(() => []),
  getBindingInfo: vi.fn(() => ({})),
}));

const UNKNOWN = { id: 'unknown', tag: 'unknown', timestamp: 'unknown' };

describe('statusRouter', () => {
  let app: OpenAPIHono<{ Bindings: Env; Variables: { auth: AuthContext } }>;

  beforeEach(() => {
    app = new OpenAPIHono<{ Bindings: Env; Variables: { auth: AuthContext } }>();
    app.use('*', async (c, next) => {
      c.set('auth', createMockAuth() as AuthContext);
      await next();
    });
    app.route('/status', statusRouter);
  });

  const get = async (path: string, env: Partial<Env> = {}) => {
    const res = await app.fetch(new Request(`http://localhost${path}`), {
      ...createMockEnv(),
      ...env,
    });
    return (await res.json()) as any;
  };

  it('reports the build metadata injected at deploy', async () => {
    const body = await get('/status', {
      VERSION: '1.2.3',
      GIT_COMMIT: 'abc123',
      BUNDLE_SHA256: 'def456',
    });

    expect(body.app).toMatchObject({
      version: '1.2.3',
      commit: 'abc123',
      bundle_sha256: 'def456',
    });
  });

  it('falls back to unknown when nothing was injected', async () => {
    const body = await get('/status');

    expect(body.app).toMatchObject({ version: 'unknown', commit: 'unknown' });
    expect(body.app.bundle_sha256).toBe('unknown');
  });

  it('keeps deployment metadata off the public endpoint', async () => {
    const body = await get('/status');

    expect(body.deployment).toBeUndefined();
  });

  it('reports Cloudflare version metadata on the detailed endpoint', async () => {
    const metadata = { id: 'v-1', tag: 'v1.2.3', timestamp: '2026-08-29T15:28:26.542Z' };

    expect((await get('/status/detailed', { CF_VERSION_METADATA: metadata })).deployment).toEqual(
      metadata
    );
    expect((await get('/status/detailed')).deployment).toEqual(UNKNOWN);
  });
});
