/**
 * Tests for tags API routes
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { createMockEnv, createMockAuth, createMockLogger } from '@/__tests__/utils/test-helpers';
import type { Logger } from '@/lib/logger';
import type { AuthContext } from '@/middleware/auth';
import { errorHandler } from '@/middleware/error-handler';
import { tagsRouter } from '@/routes/api/tags';

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => ({})),
}));

vi.mock('@/middleware/auth', () => ({
  requireScopes: () => async (_c: any, next: any) => await next(),
}));

vi.mock('@/services/images', () => ({
  ensureUser: vi.fn().mockResolvedValue(undefined),
}));

const mockListTags = vi.fn();
const mockGetTag = vi.fn();
const mockCreateTag = vi.fn();
const mockUpdateTag = vi.fn();
const mockDeleteTag = vi.fn();

vi.mock('@/services/tags', () => ({
  listTags: (...args: any[]) => mockListTags(...args),
  getTag: (...args: any[]) => mockGetTag(...args),
  createTag: (...args: any[]) => mockCreateTag(...args),
  updateTag: (...args: any[]) => mockUpdateTag(...args),
  deleteTag: (...args: any[]) => mockDeleteTag(...args),
}));

describe('tagsRouter', () => {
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
    app.route('/tags', tagsRouter);
    app.onError(errorHandler as any);
    vi.clearAllMocks();
  });

  describe('GET /tags', () => {
    it('should list tags successfully', async () => {
      mockListTags.mockResolvedValue([
        { tag_slug: 'nature', count: 5, color: '#00FF00' },
        { tag_slug: 'travel', count: 3, color: '#0000FF' },
      ]);

      const req = new Request('http://localhost/tags');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.data).toHaveLength(2);
    });
  });

  describe('GET /tags/:tag', () => {
    it('should get tag details', async () => {
      mockGetTag.mockResolvedValue({
        tag_slug: 'nature',
        count: 5,
        color: '#00FF00',
      });

      const req = new Request('http://localhost/tags/nature');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
    });

    it('should return 404 for non-existent tag', async () => {
      mockGetTag.mockResolvedValue(null);

      const req = new Request('http://localhost/tags/nonexistent');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /tags', () => {
    it('should create tag successfully', async () => {
      mockCreateTag.mockResolvedValue({
        tag_slug: 'new-tag',
        count: 0,
        color: '#FF0000',
      });

      const req = new Request('http://localhost/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tag: 'new-tag',
          description: 'Test tag',
          color: '#FF0000',
        }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(201);
    });

    it('should return 409 when trying to create duplicate tag', async () => {
      const { ConflictError } = await import('@/lib/errors');
      mockCreateTag.mockRejectedValue(new ConflictError("Tag 'duplicate-tag' already exists"));

      const req = new Request('http://localhost/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tag: 'duplicate-tag',
          description: 'Test tag',
          color: '#FF0000',
        }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(409);
      const data = (await res.json()) as any;
      expect(data.success).toBe(false);
      expect(data.error.code).toBe('CONFLICT');
      expect(data.error.message).toContain('already exists');
    });
  });

  describe('PATCH /tags/:tag', () => {
    it('should update tag successfully', async () => {
      mockUpdateTag.mockResolvedValue({
        tag_slug: 'nature',
        count: 5,
        color: '#00AA00',
      });

      const req = new Request('http://localhost/tags/nature', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ color: '#00AA00' }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
    });
  });

  describe('DELETE /tags/:tag', () => {
    it('should delete tag successfully', async () => {
      mockDeleteTag.mockResolvedValue(true);

      const req = new Request('http://localhost/tags/old-tag', {
        method: 'DELETE',
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
    });
  });
});
