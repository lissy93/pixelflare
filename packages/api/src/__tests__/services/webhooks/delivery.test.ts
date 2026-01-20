/**
 * Tests for webhook delivery
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createMockDb } from '@/__tests__/utils/test-helpers';
import { deliverWebhook } from '@/services/webhooks/delivery';
import type { WebhookWithEvents } from '@/services/webhooks/types';

// Mock the queries module
vi.mock('@/services/webhooks/queries', () => ({
  incrementFailureCount: vi.fn().mockResolvedValue(1),
  resetFailureCount: vi.fn().mockResolvedValue(undefined),
  disableWebhook: vi.fn().mockResolvedValue(undefined),
  logDelivery: vi.fn().mockResolvedValue(undefined),
}));

describe('deliverWebhook', () => {
  let mockDb: ReturnType<typeof createMockDb>;
  let originalFetch: typeof global.fetch;
  let mockFetch: ReturnType<typeof vi.fn>;

  const mockWebhook: WebhookWithEvents = {
    id: 'wh_123',
    owner: 'user@example.com',
    url: 'https://example.com/webhook',
    events: ['image.uploaded'],
    description: null,
    secret: 'test-secret-key',
    enabled: 1,
    failure_count: 0,
    last_triggered_at: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  };

  beforeEach(() => {
    mockDb = createMockDb();
    originalFetch = global.fetch;
    mockFetch = vi.fn();
    global.fetch = mockFetch as any;
    vi.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('should successfully deliver webhook with 200 response', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: () => 'OK',
    });

    const result = await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(result.success).toBe(true);
    expect(result.status).toBe(200);
    expect(result.response).toBe('OK');
    expect(result.duration_ms).toBeGreaterThanOrEqual(0);
    expect(result.error).toBeUndefined();

    expect(mockFetch).toHaveBeenCalledWith(
      mockWebhook.url,
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          'User-Agent': 'Pixelflare-Webhooks/1.0',
          'X-Webhook-Event': 'image.uploaded',
          'X-Webhook-ID': 'wh_123',
          'X-Webhook-Signature': expect.any(String),
          'X-Webhook-Delivery-Attempt': '1',
        }),
        body: expect.any(String),
      })
    );
  });

  it('should include proper payload structure', async () => {
    let capturedBody: any;
    mockFetch.mockImplementation((_url, options: any) => {
      capturedBody = JSON.parse(options.body);
      return {
        ok: true,
        status: 200,
        text: () => 'OK',
      };
    });

    await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', {
      image_id: 'img_123',
      foo: 'bar',
    });

    expect(capturedBody).toMatchObject({
      event: 'image.uploaded',
      timestamp: expect.any(String),
      data: {
        image_id: 'img_123',
        foo: 'bar',
      },
    });
  });

  it('should handle non-2xx status codes as failures', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 404,
      text: () => 'Not Found',
    });

    const result = await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(result.success).toBe(false);
    expect(result.status).toBe(404);
    expect(result.response).toBe('Not Found');
  });

  it('should handle 500 errors as failures', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      text: () => 'Internal Server Error',
    });

    const result = await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(result.success).toBe(false);
    expect(result.status).toBe(500);
  });

  it('should handle network errors', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));

    const result = await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(result.success).toBe(false);
    expect(result.status).toBe(0);
    expect(result.error).toBe('Network error');
  });

  it('should handle timeout (AbortError)', async () => {
    mockFetch.mockImplementation(() => {
      const error = new Error('The operation was aborted');
      error.name = 'AbortError';
      return Promise.reject(error);
    });

    const result = await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(result.success).toBe(false);
    expect(result.status).toBe(0);
    expect(result.error).toBe('Request timeout');
  });

  it('should truncate response body to 1024 chars', async () => {
    const largeResponse = 'x'.repeat(2000);
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: () => largeResponse,
    });

    const result = await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(result.response).toHaveLength(1024);
    expect(result.response).toBe('x'.repeat(1024));
  });

  it('should handle response body read errors gracefully', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: () => {
        throw new Error('Failed to read body');
      },
    });

    const result = await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(result.success).toBe(true);
    expect(result.status).toBe(200);
    expect(result.response).toBeUndefined();
  });

  it('should track attempt number in headers', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: () => 'OK',
    });

    await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', { image_id: 'img_123' }, 3);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({
          'X-Webhook-Delivery-Attempt': '3',
        }),
      })
    );
  });

  it('should reset failure count on success', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: () => 'OK',
    });

    const { resetFailureCount } = await import('@/services/webhooks/queries');

    await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', { image_id: 'img_123' });

    expect(resetFailureCount).toHaveBeenCalledWith(mockDb, 'wh_123');
  });

  it('should increment failure count on failure', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      text: () => 'Error',
    });

    const { incrementFailureCount } = await import('@/services/webhooks/queries');

    await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', { image_id: 'img_123' });

    expect(incrementFailureCount).toHaveBeenCalledWith(mockDb, 'wh_123');
  });

  it('should disable webhook after 10 failures', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      text: () => 'Error',
    });

    const { incrementFailureCount, disableWebhook } = await import('@/services/webhooks/queries');
    (incrementFailureCount as any).mockResolvedValue(10);

    await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', { image_id: 'img_123' });

    expect(disableWebhook).toHaveBeenCalledWith(mockDb, 'wh_123');
  });

  it('should not disable webhook before reaching 10 failures', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      text: () => 'Error',
    });

    const { incrementFailureCount, disableWebhook } = await import('@/services/webhooks/queries');
    (incrementFailureCount as any).mockResolvedValue(5);

    await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', { image_id: 'img_123' });

    expect(disableWebhook).not.toHaveBeenCalled();
  });

  it('should log all delivery attempts', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: () => 'OK',
    });

    const { logDelivery } = await import('@/services/webhooks/queries');

    await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', { image_id: 'img_123' }, 2);

    expect(logDelivery).toHaveBeenCalledWith(
      mockDb,
      'wh_123',
      'image.uploaded',
      expect.objectContaining({
        event: 'image.uploaded',
        data: { image_id: 'img_123' },
      }),
      200,
      'OK',
      expect.any(Number),
      2
    );
  });

  it('should handle different event types', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: () => 'OK',
    });

    const events = [
      'image.uploaded',
      'image.updated',
      'image.deleted',
      'image.permanently_deleted',
      'image.restored',
      'album.created',
      'album.updated',
      'album.deleted',
    ] as const;

    for (const event of events) {
      await deliverWebhook(mockDb, mockWebhook, event, { id: '123' });

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'X-Webhook-Event': event,
          }),
        })
      );

      mockFetch.mockClear();
    }
  });

  it('should include valid HMAC signature', async () => {
    let capturedSignature: string = '';
    let capturedBody: string = '';

    mockFetch.mockImplementation((_url, options: any) => {
      capturedSignature = options.headers['X-Webhook-Signature'];
      capturedBody = options.body;
      return {
        ok: true,
        status: 200,
        text: () => 'OK',
      };
    });

    await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', { image_id: 'img_123' });

    // Signature should be 64 hex characters (SHA-256)
    expect(capturedSignature).toMatch(/^[0-9a-f]{64}$/);

    // Verify signature is correctly computed
    const { signPayload } = await import('@/services/webhooks/signing');
    const expectedSignature = await signPayload(capturedBody, mockWebhook.secret);
    expect(capturedSignature).toBe(expectedSignature);
  });

  it('should handle empty data payload', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: () => 'OK',
    });

    const result = await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', {});

    expect(result.success).toBe(true);
  });

  it('should handle complex nested data', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      text: () => 'OK',
    });

    const complexData = {
      image_id: 'img_123',
      metadata: {
        tags: ['nature', 'landscape'],
        dimensions: { width: 1920, height: 1080 },
      },
      urls: ['url1', 'url2'],
    };

    const result = await deliverWebhook(mockDb, mockWebhook, 'image.uploaded', complexData);

    expect(result.success).toBe(true);
  });
});
