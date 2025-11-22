import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Hono } from 'hono';
import type { Env } from '@pixflare/shared/types';
import { authMiddleware, requireScopes, type AuthContext } from '@/middleware/auth';

// Mock dependencies
vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => ({
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    onConflictDoNothing: vi.fn().mockReturnThis(),
    run: vi.fn().mockResolvedValue({}),
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
  })),
}));

vi.mock('@/lib/crypto', () => ({
  hashApiKey: vi.fn(async (key: string) => `hashed_${key}`),
}));

vi.mock('@/services/users', () => ({
  ensureUserExists: vi.fn(() => Promise.resolve(undefined)),
}));

interface TestSuccessResponse {
  auth: AuthContext;
}

interface TestErrorResponse {
  code: string;
  message?: string;
  details?: {
    required_scopes?: string[];
  };
}

vi.mock('@/lib/logger', () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

// Helper to create test app
function createTestApp(env: Partial<Env> = {}) {
  const app = new Hono<{ Bindings: Env; Variables: { auth: AuthContext } }>();

  // Apply auth middleware
  app.use('*', authMiddleware);

  // Test endpoint
  app.get('/test', (c) => {
    const auth = c.get('auth');
    return c.json({ auth });
  });

  // Provide default env bindings
  const defaultEnv: Env = {
    R2_BUCKET: {} as Env['R2_BUCKET'],
    DB: {} as Env['DB'],
    KV_CACHE: {} as Env['KV_CACHE'],
    VARIANT_QUEUE: {} as Env['VARIANT_QUEUE'],
    CDN_PUBLIC_HOST: 'localhost:8787',
    API_HOST: 'localhost:8787',
    APP_HOST: 'localhost:5173',
    TURNSTILE_SITE_KEY: 'test',
    TURNSTILE_SECRET_KEY: 'test',
    API_HASH_SECRET: 'test-secret',
    UPLOAD_TOKEN_SECRET: 'test-upload-secret',
    ...env,
  };

  return { app, env: defaultEnv };
}

describe('authMiddleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('No-auth mode', () => {
    it('should use default owner when CF_ACCESS_AUD is not set', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: undefined,
      });

      const res = await app.request('/test', {}, env);
      const data = await res.json() as TestSuccessResponse;

      expect(res.status).toBe(200);
      expect(data.auth.owner).toBe('admin');
      expect(data.auth.email).toBe('admin@local');
      expect(data.auth.isApiKey).toBe(false);
    });

    it('should use default owner when CF_ACCESS_AUD is "dev"', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'dev',
      });

      const res = await app.request('/test', {}, env);
      const data = await res.json() as TestSuccessResponse;

      expect(res.status).toBe(200);
      expect(data.auth.owner).toBe('admin');
    });

    it('should use configurable DEFAULT_OWNER', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'dev',
        DEFAULT_OWNER: 'custom-user',
      });

      const res = await app.request('/test', {}, env);
      const data = await res.json() as TestSuccessResponse;

      expect(res.status).toBe(200);
      expect(data.auth.owner).toBe('custom-user');
      expect(data.auth.email).toBe('custom-user@local');
    });

    it('should allow X-Mock-Auth header override in no-auth mode', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'dev',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            'X-Mock-Auth': JSON.stringify({ owner: 'alice', email: 'alice@test.com' }),
          },
        },
        env
      );
      const data = await res.json() as TestSuccessResponse;

      expect(res.status).toBe(200);
      expect(data.auth.owner).toBe('alice');
      expect(data.auth.email).toBe('alice@test.com');
    });

    it('should sanitize owner from X-Mock-Auth header', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'dev',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            'X-Mock-Auth': JSON.stringify({ owner: 'Alice@Example!#$' }),
          },
        },
        env
      );
      const data = await res.json() as TestSuccessResponse;

      expect(res.status).toBe(200);
      expect(data.auth.owner).toBe('alice-example');
    });

    it('should ignore invalid X-Mock-Auth header and use default', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'dev',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            'X-Mock-Auth': 'not-valid-json',
          },
        },
        env
      );
      const data = await res.json() as TestSuccessResponse;

      expect(res.status).toBe(200);
      expect(data.auth.owner).toBe('admin');
    });

    it('should ignore X-Mock-Auth with missing owner', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'dev',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            'X-Mock-Auth': JSON.stringify({ email: 'test@test.com' }),
          },
        },
        env
      );
      const data = await res.json() as TestSuccessResponse;

      expect(res.status).toBe(200);
      expect(data.auth.owner).toBe('admin');
    });
  });

  describe('Mock auth mode', () => {
    it('should require X-Mock-Auth header when MOCK_AUTH_ENABLED=true', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'test-aud',
        MOCK_AUTH_ENABLED: 'true',
      });

      const res = await app.request('/test', {}, env);

      expect(res.status).toBe(401);
    });

    it('should authenticate with valid X-Mock-Auth header', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'test-aud',
        MOCK_AUTH_ENABLED: 'true',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            'X-Mock-Auth': JSON.stringify({ owner: 'bob', email: 'bob@test.com' }),
          },
        },
        env
      );
      const data = await res.json() as TestSuccessResponse;

      expect(res.status).toBe(200);
      expect(data.auth.owner).toBe('bob');
      expect(data.auth.email).toBe('bob@test.com');
      expect(data.auth.isApiKey).toBe(false);
    });

    it('should generate default email if not provided', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'test-aud',
        MOCK_AUTH_ENABLED: 'true',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            'X-Mock-Auth': JSON.stringify({ owner: 'charlie' }),
          },
        },
        env
      );
      const data = await res.json() as TestSuccessResponse;

      expect(res.status).toBe(200);
      expect(data.auth.owner).toBe('charlie');
      expect(data.auth.email).toBe('charlie@mock.local');
    });

    it('should reject empty owner after sanitization', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'test-aud',
        MOCK_AUTH_ENABLED: 'true',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            'X-Mock-Auth': JSON.stringify({ owner: '!@#$%' }),
          },
        },
        env
      );

      expect(res.status).toBe(401);
    });

    it('should not allow mock auth when MOCK_AUTH_ENABLED is not "true"', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'test-aud',
        MOCK_AUTH_ENABLED: 'false',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            'X-Mock-Auth': JSON.stringify({ owner: 'dave' }),
          },
        },
        env
      );

      expect(res.status).toBe(401);
    });
  });

  describe('Real auth mode (without JWT/API key - just rejection)', () => {
    it('should return 401 when no auth header provided', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'real-aud',
        CF_ACCESS_CERTS_URL: 'https://auth.example.com/certs',
        MOCK_AUTH_ENABLED: 'false',
      });

      const res = await app.request('/test', {}, env);
      const data = await res.json() as TestErrorResponse;

      expect(res.status).toBe(401);
      expect(data.code).toBe('UNAUTHORIZED');
      expect(data.message).toBe('Missing authentication');
    });

    it('should return 401 for invalid Bearer token', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'real-aud',
        CF_ACCESS_CERTS_URL: 'https://auth.example.com/certs',
        MOCK_AUTH_ENABLED: 'false',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            Authorization: 'Bearer invalid-token',
          },
        },
        env
      );
      const data = await res.json() as TestErrorResponse;

      expect(res.status).toBe(401);
      expect(data.code).toBe('UNAUTHORIZED');
    });

    it('should return 401 for malformed Authorization header', async () => {
      const { app, env } = createTestApp({
        CF_ACCESS_AUD: 'real-aud',
        MOCK_AUTH_ENABLED: 'false',
      });

      const res = await app.request(
        '/test',
        {
          headers: {
            Authorization: 'Basic dXNlcjpwYXNz',
          },
        },
        env
      );
      const data = await res.json() as TestErrorResponse;

      expect(res.status).toBe(401);
      expect(data.message).toBe('Missing authentication');
    });
  });
});

describe('requireScopes', () => {
  function createScopedApp() {
    const app = new Hono<{ Bindings: Env; Variables: { auth: AuthContext } }>();

    // Mock auth (set by previous middleware)
    app.use('*', async (c, next) => {
      const mockAuth = c.req.header('X-Test-Auth');
      if (mockAuth) {
        c.set('auth', JSON.parse(mockAuth));
      }
      await next();
    });

    // Apply scope check
    app.use('/write', requireScopes('write'));
    app.use('/read-write', requireScopes('read', 'write'));

    app.get('/write', (c) => c.json({ ok: true }));
    app.get('/read-write', (c) => c.json({ ok: true }));

    return app;
  }

  it('should allow non-API-key auth (full access)', async () => {
    const app = createScopedApp();

    const res = await app.request('/write', {
      headers: {
        'X-Test-Auth': JSON.stringify({
          owner: 'user1',
          isApiKey: false,
        }),
      },
    });

    expect(res.status).toBe(200);
  });

  it('should allow API key with required scope', async () => {
    const app = createScopedApp();

    const res = await app.request('/write', {
      headers: {
        'X-Test-Auth': JSON.stringify({
          owner: 'user1',
          isApiKey: true,
          scopes: ['read', 'write'],
        }),
      },
    });

    expect(res.status).toBe(200);
  });

  it('should deny API key without required scope', async () => {
    const app = createScopedApp();

    const res = await app.request('/write', {
      headers: {
        'X-Test-Auth': JSON.stringify({
          owner: 'user1',
          isApiKey: true,
          scopes: ['read'],
        }),
      },
    });
    const data = await res.json() as TestErrorResponse;

    expect(res.status).toBe(403);
    expect(data.code).toBe('FORBIDDEN');
    expect(data.details?.required_scopes).toEqual(['write']);
  });

  it('should require all scopes when multiple specified', async () => {
    const app = createScopedApp();

    const res = await app.request('/read-write', {
      headers: {
        'X-Test-Auth': JSON.stringify({
          owner: 'user1',
          isApiKey: true,
          scopes: ['read'], // missing 'write'
        }),
      },
    });

    expect(res.status).toBe(403);
  });

  it('should allow when all required scopes present', async () => {
    const app = createScopedApp();

    const res = await app.request('/read-write', {
      headers: {
        'X-Test-Auth': JSON.stringify({
          owner: 'user1',
          isApiKey: true,
          scopes: ['read', 'write', 'delete'],
        }),
      },
    });

    expect(res.status).toBe(200);
  });

  it('should return 401 if no auth context', async () => {
    const app = createScopedApp();

    const res = await app.request('/write', {});
    const data = await res.json() as TestErrorResponse;

    expect(res.status).toBe(401);
    expect(data.code).toBe('UNAUTHORIZED');
  });
});
