/**
 * Tests for favourites API routes
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { createMockEnv, createMockAuth } from '@/__tests__/utils/test-helpers';
import type { AuthContext } from '@/middleware/auth';
import { favouritesRouter } from '@/routes/api/favourites';

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => ({})),
}));

vi.mock('@/middleware/auth', () => ({
  requireScopes: () => async (_c: any, next: any) => await next(),
}));

const mockAddFavourite = vi.fn();
const mockRemoveFavourite = vi.fn();
const mockGetImage = vi.fn();
const mockListImages = vi.fn();

vi.mock('@/services/favourites', () => ({
  addFavourite: (...args: any[]) => mockAddFavourite(...args),
  removeFavourite: (...args: any[]) => mockRemoveFavourite(...args),
}));

vi.mock('@/services/images', () => ({
  getImage: (...args: any[]) => mockGetImage(...args),
  listImages: (...args: any[]) => mockListImages(...args),
}));

describe('favouritesRouter', () => {
  let app: OpenAPIHono<{ Bindings: Env; Variables: { auth: AuthContext } }>;
  let mockEnv: any;

  beforeEach(() => {
    app = new OpenAPIHono<{ Bindings: Env; Variables: { auth: AuthContext } }>();
    mockEnv = createMockEnv();
    app.use('*', async (c, next) => {
      c.set('auth', createMockAuth());
      await next();
    });
    app.route('/', favouritesRouter);
    vi.clearAllMocks();

    // Default mocks
    mockGetImage.mockResolvedValue({
      id: 'img123',
      owner: 'user@example.com',
      filename: 'test.jpg',
    });
    mockListImages.mockResolvedValue({ data: [], cursor: null, has_more: false });
  });

  describe('GET /favourites', () => {
    it('should list favourited images successfully', async () => {
      mockListImages.mockResolvedValue({
        data: [
          { id: 'img1', filename: 'photo1.jpg', is_favourited: true },
          { id: 'img2', filename: 'photo2.jpg', is_favourited: true },
        ],
        cursor: null,
        has_more: false,
      });

      const req = new Request('http://localhost/favourites');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.data).toHaveLength(2);
    });
  });

  describe('POST /images/:id/favourite', () => {
    it('should add favourite successfully', async () => {
      mockAddFavourite.mockResolvedValue(undefined);

      const req = new Request('http://localhost/images/img123/favourite', {
        method: 'POST',
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
    });
  });

  describe('DELETE /images/:id/favourite', () => {
    it('should remove favourite successfully', async () => {
      mockRemoveFavourite.mockResolvedValue(undefined);

      const req = new Request('http://localhost/images/img123/favourite', {
        method: 'DELETE',
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
    });
  });
});
