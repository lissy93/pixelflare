/**
 * Tests for API keys routes
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { keysRouter } from '@/routes/api/keys';
import { Hono } from 'hono';
import { createMockEnv, createMockAuth, createMockLogger } from '../utils/test-helpers';
import { errorHandler } from '@/middleware/error-handler';

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => ({})),
}));

vi.mock('@/middleware/auth', () => ({
  requireScopes: () => async (c: any, next: any) => await next(),
}));

vi.mock('@/lib/validation', () => ({
  validateBody: vi.fn().mockImplementation(async (_c, _schema) => ({ name: 'Test', scopes: ['read'] })),
  schemas: {},
}));

const mockListApiKeys = vi.fn();
const mockCreateApiKey = vi.fn();
const mockRevokeApiKey = vi.fn();

vi.mock('@/services/keys', () => ({
  listApiKeys: (...args: any[]) => mockListApiKeys(...args),
  createApiKey: (...args: any[]) => mockCreateApiKey(...args),
  revokeApiKey: (...args: any[]) => mockRevokeApiKey(...args),
}));

describe('keysRouter', () => {
  let app: Hono;
  let mockEnv: any;

  beforeEach(() => {
    app = new Hono();
    mockEnv = createMockEnv();
    app.use('*', async (c, next) => {
      c.set('auth', createMockAuth());
      c.set('logger', createMockLogger());
      await next();
    });
    app.route('/keys', keysRouter);
    app.onError(errorHandler);
    vi.clearAllMocks();
  });

  describe('GET /keys', () => {
    it('should list API keys successfully', async () => {
      mockListApiKeys.mockResolvedValue([
        {
          key_id: 'key_123',
          name: 'Test Key',
          scopes: '["read","write"]',
          created_at: new Date().toISOString(),
        },
      ]);

      const req = new Request('http://localhost/keys');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.data).toHaveLength(1);
    });
  });

  describe('POST /keys', () => {
    it('should create API key successfully', async () => {
      mockCreateApiKey.mockResolvedValue({
        key_id: 'key_456',
        key: 'pxf_test123',
        name: 'New Key',
        scopes: ['read', 'write'],
      });

      const req = new Request('http://localhost/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'New Key',
          scopes: ['read', 'write'],
        }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.key).toBeDefined();
    });
  });

  describe('DELETE /keys/:keyId', () => {
    it('should revoke API key successfully', async () => {
      mockRevokeApiKey.mockResolvedValue(true);

      const req = new Request('http://localhost/keys/key_123', {
        method: 'DELETE',
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(204);
    });

    it('should return 404 for non-existent key', async () => {
      mockRevokeApiKey.mockResolvedValue(false);

      const req = new Request('http://localhost/keys/nonexistent', {
        method: 'DELETE',
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(404);
    });
  });
});
