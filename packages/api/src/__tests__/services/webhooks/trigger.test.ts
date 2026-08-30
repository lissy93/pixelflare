/**
 * Tests for webhook trigger logic
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { WebhookEvent } from '@pixflare/shared/types';
import { createMockDb, createMockEnv } from '@/__tests__/utils/test-helpers';
import { triggerWebhooks } from '@/services/webhooks/trigger';

// Mock the queries module
vi.mock('@/services/webhooks/queries', () => ({
  getWebhooksForEvent: vi.fn(),
  updateLastTriggered: vi.fn().mockResolvedValue(undefined),
}));

describe('triggerWebhooks', () => {
  let mockDb: ReturnType<typeof createMockDb>;
  let mockEnv: ReturnType<typeof createMockEnv>;

  beforeEach(() => {
    mockDb = createMockDb();
    mockEnv = createMockEnv();
    mockEnv.WEBHOOK_QUEUE = {
      send: vi.fn().mockResolvedValue(undefined),
      sendBatch: vi.fn().mockResolvedValue(undefined),
    } as unknown as typeof mockEnv.WEBHOOK_QUEUE;
    vi.clearAllMocks();
  });

  it('should enqueue webhooks for configured event', async () => {
    const mockWebhooks = [
      {
        id: 'wh_123',
        owner: 'user@example.com',
        url: 'https://example.com/webhook1',
        events: ['image.uploaded'] as WebhookEvent[],
        description: null,
        secret: 'secret1',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
      {
        id: 'wh_456',
        owner: 'user@example.com',
        url: 'https://example.com/webhook2',
        events: ['image.uploaded'] as WebhookEvent[],
        description: null,
        secret: 'secret2',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
    ];

    const { getWebhooksForEvent, updateLastTriggered } =
      await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue(mockWebhooks);

    await triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(mockEnv.WEBHOOK_QUEUE!.sendBatch).toHaveBeenCalledWith([
      {
        body: {
          webhook_id: 'wh_123',
          owner: 'user@example.com',
          event_type: 'image.uploaded',
          payload: { image_id: 'img_123' },
          retry_count: 0,
          triggered_at: expect.any(String),
        },
      },
      {
        body: {
          webhook_id: 'wh_456',
          owner: 'user@example.com',
          event_type: 'image.uploaded',
          payload: { image_id: 'img_123' },
          retry_count: 0,
          triggered_at: expect.any(String),
        },
      },
    ]);

    expect(updateLastTriggered).toHaveBeenCalledTimes(2);
    expect(updateLastTriggered).toHaveBeenCalledWith(mockDb, 'wh_123');
    expect(updateLastTriggered).toHaveBeenCalledWith(mockDb, 'wh_456');
  });

  it('should not enqueue when no webhooks are configured', async () => {
    const { getWebhooksForEvent } = await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue([]);

    await triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(mockEnv.WEBHOOK_QUEUE!.sendBatch).not.toHaveBeenCalled();
  });

  it('should gracefully handle missing WEBHOOK_QUEUE', async () => {
    mockEnv.WEBHOOK_QUEUE = undefined;

    // Should not throw
    await expect(
      triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.uploaded', {
        image_id: 'img_123',
      })
    ).resolves.toBeUndefined();
  });

  it('should handle all event types', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: [] as WebhookEvent[],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhooksForEvent } = await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue([mockWebhook]);

    const events: WebhookEvent[] = [
      'image.uploaded',
      'image.updated',
      'image.deleted',
      'image.permanently_deleted',
      'image.restored',
      'album.created',
      'album.updated',
      'album.deleted',
    ];

    for (const event of events) {
      await triggerWebhooks(mockDb, mockEnv, 'user@example.com', event, { id: '123' });

      expect(mockEnv.WEBHOOK_QUEUE!.sendBatch).toHaveBeenCalledWith([
        expect.objectContaining({
          body: expect.objectContaining({
            event_type: event,
          }),
        }),
      ]);

      (mockEnv.WEBHOOK_QUEUE!.sendBatch as any).mockClear();
    }
  });

  it('should include payload data in queue message', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'] as WebhookEvent[],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhooksForEvent } = await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue([mockWebhook]);

    const payload = {
      image_id: 'img_123',
      filename: 'test.jpg',
      album: 'vacation',
    };

    await triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.uploaded', payload);

    expect(mockEnv.WEBHOOK_QUEUE!.sendBatch).toHaveBeenCalledWith([
      {
        body: expect.objectContaining({
          payload,
        }),
      },
    ]);
  });

  it('should set retry_count to 0 for initial trigger', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'] as WebhookEvent[],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhooksForEvent } = await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue([mockWebhook]);

    await triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.uploaded', {
      image_id: 'img_123',
    });

    expect(mockEnv.WEBHOOK_QUEUE!.sendBatch).toHaveBeenCalledWith([
      expect.objectContaining({
        body: expect.objectContaining({
          retry_count: 0,
        }),
      }),
    ]);
  });

  it('should include timestamp in queue message', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'] as WebhookEvent[],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhooksForEvent } = await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue([mockWebhook]);

    const beforeTime = new Date().toISOString();
    await triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.uploaded', {
      image_id: 'img_123',
    });
    const afterTime = new Date().toISOString();

    expect(mockEnv.WEBHOOK_QUEUE!.sendBatch).toHaveBeenCalledWith([
      expect.objectContaining({
        body: expect.objectContaining({
          triggered_at: expect.any(String),
        }),
      }),
    ]);

    const call = (mockEnv.WEBHOOK_QUEUE!.sendBatch as any).mock.calls[0][0];
    const triggeredAt = call[0].body.triggered_at;

    // Timestamp should be between before and after
    expect(triggeredAt >= beforeTime).toBe(true);
    expect(triggeredAt <= afterTime).toBe(true);
  });

  it('should never throw errors (non-blocking guarantee)', async () => {
    const { getWebhooksForEvent } = await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockRejectedValue(new Error('Database error'));

    // Should not throw despite error
    await expect(
      triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.uploaded', {
        image_id: 'img_123',
      })
    ).resolves.toBeUndefined();
  });

  it('should handle queue sendBatch errors gracefully', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'] as WebhookEvent[],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhooksForEvent } = await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue([mockWebhook]);

    (mockEnv.WEBHOOK_QUEUE!.sendBatch as any).mockRejectedValue(new Error('Queue error'));

    // Should not throw despite queue error
    await expect(
      triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.uploaded', {
        image_id: 'img_123',
      })
    ).resolves.toBeUndefined();
  });

  it('should handle updateLastTriggered errors gracefully', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'] as WebhookEvent[],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhooksForEvent, updateLastTriggered } =
      await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue([mockWebhook]);
    (updateLastTriggered as any).mockRejectedValue(new Error('Update error'));

    // Should not throw despite update error
    await expect(
      triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.uploaded', {
        image_id: 'img_123',
      })
    ).resolves.toBeUndefined();
  });

  it('should handle empty payload', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.deleted'] as WebhookEvent[],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhooksForEvent } = await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue([mockWebhook]);

    await triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.deleted', {});

    expect(mockEnv.WEBHOOK_QUEUE!.sendBatch).toHaveBeenCalledWith([
      expect.objectContaining({
        body: expect.objectContaining({
          payload: {},
        }),
      }),
    ]);
  });

  it('should handle complex nested payload', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.updated'] as WebhookEvent[],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhooksForEvent } = await import('@/services/webhooks/queries');
    (getWebhooksForEvent as any).mockResolvedValue([mockWebhook]);

    const complexPayload = {
      image_id: 'img_123',
      changes: {
        tags: { added: ['nature'], removed: ['urban'] },
        metadata: { width: 1920, height: 1080 },
      },
      urls: ['url1', 'url2'],
    };

    await triggerWebhooks(mockDb, mockEnv, 'user@example.com', 'image.updated', complexPayload);

    expect(mockEnv.WEBHOOK_QUEUE!.sendBatch).toHaveBeenCalledWith([
      expect.objectContaining({
        body: expect.objectContaining({
          payload: complexPayload,
        }),
      }),
    ]);
  });
});
