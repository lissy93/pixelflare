/**
 * Tests for webhooks API routes
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { createMockEnv, createMockAuth, createMockLogger } from '@/__tests__/utils/test-helpers';
import { NotFoundError } from '@/lib/errors';
import type { Logger } from '@/lib/logger';
import type { AuthContext } from '@/middleware/auth';
import { errorHandler } from '@/middleware/error-handler';
import { webhooksRouter } from '@/routes/api/webhooks';

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(() => ({})),
}));

vi.mock('@/middleware/auth', () => ({
  requireScopes: () => async (_c: any, next: any) => await next(),
  requireScopesByMethod: () => async (_c: any, next: any) => await next(),
}));

const mockListWebhooks = vi.fn();
const mockGetWebhook = vi.fn();
const mockCreateWebhook = vi.fn();
const mockUpdateWebhook = vi.fn();
const mockDeleteWebhook = vi.fn();
const mockCountWebhooks = vi.fn();
const mockGetRecentDeliveries = vi.fn();
const mockDeliverWebhook = vi.fn();
const mockValidateWebhookUrl = vi.fn();

vi.mock('@/services/webhooks/queries', () => ({
  listWebhooks: (...args: any[]) => mockListWebhooks(...args),
  getWebhook: (...args: any[]) => mockGetWebhook(...args),
  createWebhook: (...args: any[]) => mockCreateWebhook(...args),
  updateWebhook: (...args: any[]) => mockUpdateWebhook(...args),
  deleteWebhook: (...args: any[]) => mockDeleteWebhook(...args),
  countWebhooks: (...args: any[]) => mockCountWebhooks(...args),
  getRecentDeliveries: (...args: any[]) => mockGetRecentDeliveries(...args),
}));

vi.mock('@/services/webhooks/delivery', () => ({
  deliverWebhook: (...args: any[]) => mockDeliverWebhook(...args),
}));

vi.mock('@/services/webhooks/validation', () => ({
  validateWebhookUrl: (...args: any[]) => mockValidateWebhookUrl(...args),
  generateWebhookSecret: () => 'test-secret-abc123',
}));

describe('webhooksRouter', () => {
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
    app.route('/webhooks', webhooksRouter);
    app.onError(errorHandler as any);
    vi.clearAllMocks();
  });

  describe('GET /webhooks', () => {
    it('should list webhooks successfully', async () => {
      mockListWebhooks.mockResolvedValue([
        {
          id: 'wh_123',
          url: 'https://example.com/webhook',
          events: ['image.uploaded'],
          description: 'Test webhook',
          enabled: 1,
          failure_count: 0,
          last_triggered_at: null,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ]);

      const req = new Request('http://localhost/webhooks');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.data).toHaveLength(1);
      expect(data.data[0].id).toBe('wh_123');
    });

    it('should return empty array when no webhooks', async () => {
      mockListWebhooks.mockResolvedValue([]);

      const req = new Request('http://localhost/webhooks');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.data).toEqual([]);
    });
  });

  describe('POST /webhooks', () => {
    it('should create webhook successfully', async () => {
      mockCountWebhooks.mockResolvedValue(5);
      mockValidateWebhookUrl.mockReturnValue(undefined); // No error
      mockCreateWebhook.mockResolvedValue({
        id: 'wh_new',
        url: 'https://example.com/webhook',
        events: ['image.uploaded'],
        description: 'New webhook',
        secret: 'secret123abc',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      });

      const req = new Request('http://localhost/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://example.com/webhook',
          events: ['image.uploaded'],
          description: 'New webhook',
        }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(201);
      const data = (await res.json()) as any;
      expect(data.id).toBe('wh_new');
      expect(data.secret).toBeDefined(); // Secret should be returned on creation
    });

    it('should reject when quota exceeded', async () => {
      mockCountWebhooks.mockResolvedValue(10); // Max webhooks reached

      const req = new Request('http://localhost/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://example.com/webhook',
          events: ['image.uploaded'],
        }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(402); // Quota exceeded
    });

    it('should reject invalid URL', async () => {
      mockCountWebhooks.mockResolvedValue(0);
      const { ValidationError } = await import('@/lib/errors');
      mockValidateWebhookUrl.mockImplementation(() => {
        throw new ValidationError('Invalid URL');
      });

      const req = new Request('http://localhost/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'http://example.com/webhook', // HTTP not HTTPS
          events: ['image.uploaded'],
        }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(400);
    });
  });

  describe('GET /webhooks/:id', () => {
    it('should get webhook by ID successfully', async () => {
      mockGetWebhook.mockResolvedValue({
        id: 'wh_123',
        url: 'https://example.com/webhook',
        events: ['image.uploaded'],
        description: 'Test webhook',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      });

      const req = new Request('http://localhost/webhooks/wh_123');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.id).toBe('wh_123');
      expect(data.secret).toBeUndefined(); // Secret should not be returned
    });

    it('should return 404 for non-existent webhook', async () => {
      mockGetWebhook.mockRejectedValue(new NotFoundError('Webhook not found'));

      const req = new Request('http://localhost/webhooks/wh_nonexistent');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(404);
    });
  });

  describe('PATCH /webhooks/:id', () => {
    it('should update webhook successfully', async () => {
      mockValidateWebhookUrl.mockReturnValue(undefined);
      mockUpdateWebhook.mockResolvedValue({
        id: 'wh_123',
        url: 'https://example.com/new-webhook',
        events: ['image.uploaded', 'image.deleted'],
        description: 'Updated webhook',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T01:00:00Z',
      });

      const req = new Request('http://localhost/webhooks/wh_123', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://example.com/new-webhook',
          description: 'Updated webhook',
        }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.description).toBe('Updated webhook');
      expect(data.secret).toBeUndefined(); // Secret should not be returned
    });

    it('should allow disabling webhook', async () => {
      mockUpdateWebhook.mockResolvedValue({
        id: 'wh_123',
        url: 'https://example.com/webhook',
        events: ['image.uploaded'],
        description: null,
        enabled: 0, // Disabled
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T01:00:00Z',
      });

      const req = new Request('http://localhost/webhooks/wh_123', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: false,
        }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.enabled).toBe(false);
    });

    it('should return 404 for non-existent webhook', async () => {
      mockUpdateWebhook.mockRejectedValue(new NotFoundError('Webhook not found'));

      const req = new Request('http://localhost/webhooks/wh_nonexistent', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: false,
        }),
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /webhooks/:id', () => {
    it('should delete webhook successfully', async () => {
      mockDeleteWebhook.mockResolvedValue(undefined);

      const req = new Request('http://localhost/webhooks/wh_123', {
        method: 'DELETE',
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(204);
    });

    it('should return 404 for non-existent webhook', async () => {
      mockDeleteWebhook.mockRejectedValue(new NotFoundError('Webhook not found'));

      const req = new Request('http://localhost/webhooks/wh_nonexistent', {
        method: 'DELETE',
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(404);
    });
  });

  describe('POST /webhooks/:id/test', () => {
    it('should test webhook successfully', async () => {
      mockGetWebhook.mockResolvedValue({
        id: 'wh_123',
        url: 'https://example.com/webhook',
        events: ['image.uploaded'],
        description: null,
        secret: 'secret',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      });

      mockDeliverWebhook.mockResolvedValue({
        success: true,
        status: 200,
        duration_ms: 123,
      });

      const req = new Request('http://localhost/webhooks/wh_123/test', {
        method: 'POST',
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.success).toBe(true);
      expect(data.message).toContain('delivered successfully');
    });

    it('should handle test delivery failure', async () => {
      mockGetWebhook.mockResolvedValue({
        id: 'wh_123',
        url: 'https://example.com/webhook',
        events: ['image.uploaded'],
        description: null,
        secret: 'secret',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      });

      mockDeliverWebhook.mockResolvedValue({
        success: false,
        status: 500,
        error: 'Server error',
        duration_ms: 100,
      });

      const req = new Request('http://localhost/webhooks/wh_123/test', {
        method: 'POST',
      });
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.success).toBe(false);
      expect(data.message).toContain('failed');
    });
  });

  describe('GET /webhooks/:id/deliveries', () => {
    it('should list webhook deliveries successfully', async () => {
      mockGetRecentDeliveries.mockResolvedValue([
        {
          id: 'whd_1',
          event_type: 'image.uploaded',
          status: 200,
          duration_ms: 123,
          attempt: 1,
          delivered_at: '2024-01-01T00:00:00Z',
        },
        {
          id: 'whd_2',
          event_type: 'image.deleted',
          status: 200,
          duration_ms: 98,
          attempt: 1,
          delivered_at: '2024-01-01T00:01:00Z',
        },
      ]);

      const req = new Request('http://localhost/webhooks/wh_123/deliveries');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.data).toHaveLength(2);
      expect(data.data[0].event_type).toBe('image.uploaded');
    });

    it('should return empty array when no deliveries', async () => {
      mockGetRecentDeliveries.mockResolvedValue([]);

      const req = new Request('http://localhost/webhooks/wh_123/deliveries');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.data).toEqual([]);
    });

    it('should return 404 for non-existent webhook', async () => {
      mockGetRecentDeliveries.mockRejectedValue(new NotFoundError('Webhook not found'));

      const req = new Request('http://localhost/webhooks/wh_nonexistent/deliveries');
      const res = await app.fetch(req, mockEnv);

      expect(res.status).toBe(404);
    });
  });
});
