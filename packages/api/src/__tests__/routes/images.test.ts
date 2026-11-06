/**
 * Tests for images API routes
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import {
  createMockEnv,
  createMockAuth,
  createMockImage,
  createMockLogger,
} from '@/__tests__/utils/test-helpers';
import type { Logger } from '@/lib/logger';
import type { AuthContext } from '@/middleware/auth';
import { errorHandler } from '@/middleware/error-handler';
import { imagesRouter } from '@/routes/api/images';

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => ({})),
}));

vi.mock('@/middleware/auth', () => ({
  requireScopes: () => async (_c: any, next: any) => await next(),
}));

const mockListImages = vi.fn();
const mockGetImage = vi.fn();
const mockCreateImage = vi.fn();
const mockUpdateImage = vi.fn();
const mockDeleteImage = vi.fn();
const mockRestoreImage = vi.fn();
const mockRequestVariants = vi.fn();
const mockEnsureUser = vi.fn();

vi.mock('@/services/images', () => ({
  listImages: (...args: any[]) => mockListImages(...args),
  getImage: (...args: any[]) => mockGetImage(...args),
  createImage: (...args: any[]) => mockCreateImage(...args),
  updateImage: (...args: any[]) => mockUpdateImage(...args),
  deleteImage: (...args: any[]) => mockDeleteImage(...args),
  restoreImage: (...args: any[]) => mockRestoreImage(...args),
  requestVariants: (...args: any[]) => mockRequestVariants(...args),
  ensureUser: (...args: any[]) => mockEnsureUser(...args),
}));

vi.mock('@/services/albums', () => ({
  ensureDefaultAlbum: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/turnstile', () => ({
  verifyTurnstileToken: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock('@/lib/rate-limit', () => ({
  checkUploadRateLimit: vi.fn().mockResolvedValue({ allowed: true }),
}));

vi.mock('@/lib/storage', () => ({
  generateSignedUploadUrl: vi.fn().mockResolvedValue({
    url: 'https://r2.example.com/upload',
    fields: { key: 'test-key' },
  }),
}));

describe('imagesRouter', () => {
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
    app.route('/images', imagesRouter);
    app.onError(errorHandler as any);
    vi.clearAllMocks();

    mockEnsureUser.mockResolvedValue(undefined);
  });

  describe('GET /images', () => {
    it('should list images successfully', async () => {
      mockListImages.mockResolvedValue({
        data: [createMockImage(), createMockImage({ id: 'img2' })],
        cursor: null,
        has_more: false,
      });

      const req = new Request('http://localhost/images');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.data).toHaveLength(2);
    });
  });

  describe('GET /images/:id', () => {
    it('should get image by ID', async () => {
      mockGetImage.mockResolvedValue(createMockImage());

      const req = new Request('http://localhost/images/img123');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.id).toBeDefined();
    });

    it('should return 404 for non-existent image', async () => {
      mockGetImage.mockResolvedValue(null);

      const req = new Request('http://localhost/images/nonexistent');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /images/:id', () => {
    it('should update image successfully', async () => {
      mockUpdateImage.mockResolvedValue(createMockImage({ title: 'Updated' }));

      const req = new Request('http://localhost/images/img123', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Updated' }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
    });

    const patch = (body: unknown) =>
      app.fetch(
        new Request('http://localhost/images/img123', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
        mockEnv
      );

    // an unknown value used to clear the expiry instead of failing
    it('rejects an unknown expiration without touching the image', async () => {
      const res = await patch({ expiration: '30d' });

      expect(res.status).toBe(400);
      expect(mockUpdateImage).not.toHaveBeenCalled();
    });

    it('passes never through as forever', async () => {
      mockUpdateImage.mockResolvedValue(createMockImage());

      const res = await patch({ expiration: 'never' });

      expect(res.status).toBe(200);
      expect(mockUpdateImage.mock.calls[0]?.[3]).toMatchObject({ expiration: 'forever' });
    });
  });
});
