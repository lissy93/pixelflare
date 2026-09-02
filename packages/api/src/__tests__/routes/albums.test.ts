/**
 * Tests for albums API routes
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import {
  createMockEnv,
  createMockAuth,
  createMockAlbum,
  createMockLogger,
} from '@/__tests__/utils/test-helpers';
import type { Logger } from '@/lib/logger';
import type { AuthContext } from '@/middleware/auth';
import { errorHandler } from '@/middleware/error-handler';
import { albumsRouter } from '@/routes/api/albums';

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => ({})),
}));

vi.mock('@/middleware/auth', () => ({
  requireScopes: () => async (_c: any, next: any) => await next(),
}));

const mockListAlbums = vi.fn();
const mockGetAlbum = vi.fn();
const mockCreateAlbum = vi.fn();
const mockUpdateAlbum = vi.fn();
const mockDeleteAlbum = vi.fn();
const mockEnsureUser = vi.fn();

vi.mock('@/services/albums', () => ({
  listAlbums: (...args: any[]) => mockListAlbums(...args),
  getAlbum: (...args: any[]) => mockGetAlbum(...args),
  createAlbum: (...args: any[]) => mockCreateAlbum(...args),
  updateAlbum: (...args: any[]) => mockUpdateAlbum(...args),
  deleteAlbum: (...args: any[]) => mockDeleteAlbum(...args),
}));

vi.mock('@/services/images', () => ({
  ensureUser: (...args: any[]) => mockEnsureUser(...args),
}));

describe('albumsRouter', () => {
  let app: OpenAPIHono<{ Bindings: Env; Variables: { auth: AuthContext; logger: Logger } }>;
  let mockEnv: any;

  beforeEach(() => {
    app = new OpenAPIHono<{ Bindings: Env; Variables: { auth: AuthContext; logger: Logger } }>();
    mockEnv = createMockEnv();
    app.use('*', async (c, next) => {
      c.set('auth', createMockAuth());
      c.set('logger', createMockLogger() as any);
      await next();
    });
    app.route('/albums', albumsRouter);
    app.onError(errorHandler as any);
    vi.clearAllMocks();

    mockEnsureUser.mockResolvedValue(undefined);
  });

  describe('GET /albums', () => {
    it('should list albums successfully', async () => {
      const mockAlbums = [createMockAlbum(), createMockAlbum({ album_slug: 'album2' })];
      mockListAlbums.mockResolvedValue(mockAlbums);

      const req = new Request('http://localhost/albums');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const json = (await res.json()) as any;
      expect(json.data).toEqual(mockAlbums);
    });
  });

  describe('GET /albums/:album', () => {
    it('should get album by slug', async () => {
      mockGetAlbum.mockResolvedValue(createMockAlbum());

      const req = new Request('http://localhost/albums/test-album');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.album_slug).toBeDefined();
    });

    it('should return 404 for non-existent album', async () => {
      mockGetAlbum.mockResolvedValue(null);

      const req = new Request('http://localhost/albums/nonexistent');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /albums/:album', () => {
    const patch = (body: unknown) =>
      new Request('http://localhost/albums/test-album', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

    it('should accept colour and favourite settings', async () => {
      mockUpdateAlbum.mockResolvedValue(createMockAlbum({ color: 'blue', is_favourited: true }));

      const res = await app.fetch(patch({ color: 'blue', is_favourited: true }), mockEnv);

      expect(res.status).toBe(200);
      expect(mockUpdateAlbum).toHaveBeenCalledWith(
        expect.anything(),
        expect.any(String),
        'test-album',
        expect.objectContaining({ color: 'blue', is_favourited: true }),
        expect.anything()
      );
    });

    it('should accept a null colour to clear it', async () => {
      mockUpdateAlbum.mockResolvedValue(createMockAlbum({ color: null }));

      const res = await app.fetch(patch({ color: null }), mockEnv);

      expect(res.status).toBe(200);
      expect(mockUpdateAlbum).toHaveBeenCalledWith(
        expect.anything(),
        expect.any(String),
        'test-album',
        expect.objectContaining({ color: null }),
        expect.anything()
      );
    });

    it('should reject a non-boolean is_favourited', async () => {
      const res = await app.fetch(patch({ is_favourited: 'yes' }), mockEnv);

      expect(res.status).toBe(400);
      expect(mockUpdateAlbum).not.toHaveBeenCalled();
    });
  });
});
