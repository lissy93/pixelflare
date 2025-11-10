/**
 * Tests for albums API routes
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { albumsRouter } from '@/routes/api/albums';
import { Hono } from 'hono';
import { createMockEnv, createMockAuth, createMockAlbum, createMockLogger } from '../utils/test-helpers';
import { errorHandler } from '@/middleware/error-handler';

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => ({})),
}));

vi.mock('@/middleware/auth', () => ({
  requireScopes: () => async (c: any, next: any) => await next(),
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

vi.mock('@/lib/validation', () => ({
  validateBody: vi.fn().mockImplementation(async (c, _schema) => {
    const body = await c.req.json();
    return body;
  }),
  schemas: {},
}));

describe('albumsRouter', () => {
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
    app.route('/albums', albumsRouter);
    app.onError(errorHandler);
    vi.clearAllMocks();

    mockEnsureUser.mockResolvedValue(undefined);
  });

  describe('GET /albums', () => {
    it('should list albums successfully', async () => {
      const mockResult = {
        data: [createMockAlbum(), createMockAlbum({ album_slug: 'album2' })],
        cursor: null,
        has_more: false,
      };
      mockListAlbums.mockResolvedValue(mockResult);

      const req = new Request('http://localhost/albums');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data).toEqual(mockResult);
    });
  });

  describe('GET /albums/:album', () => {
    it('should get album by slug', async () => {
      mockGetAlbum.mockResolvedValue(createMockAlbum());

      const req = new Request('http://localhost/albums/test-album');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.album_slug).toBeDefined();
    });

    it('should return 404 for non-existent album', async () => {
      mockGetAlbum.mockResolvedValue(null);

      const req = new Request('http://localhost/albums/nonexistent');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(404);
    });
  });

});
