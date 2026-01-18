/**
 * Tests for webhook queue consumer
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { WebhookQueueMessage } from '@pixflare/shared/types';
import { createMockEnv } from '@/__tests__/utils/test-helpers';
import { handleWebhookQueue } from '@/queue/webhook-consumer';

// Mock the webhooks service
vi.mock('@/services/webhooks', () => ({
  getWebhook: vi.fn(),
  deliverWebhook: vi.fn(),
  WEBHOOK_CONFIG: {
    MAX_RETRIES: 3,
    RETRY_DELAYS: [30, 300, 1800], // 30s, 5min, 30min
  },
}));

describe('webhook queue consumer', () => {
  let mockEnv: ReturnType<typeof createMockEnv>;

  beforeEach(() => {
    mockEnv = createMockEnv();
    vi.clearAllMocks();
  });

  it('should process webhook delivery successfully', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhook, deliverWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockResolvedValue(mockWebhook);
    (deliverWebhook as any).mockResolvedValue({
      success: true,
      status: 200,
      duration_ms: 123,
    });

    const queueMessage: WebhookQueueMessage = {
      webhook_id: 'wh_123',
      owner: 'user@example.com',
      event_type: 'image.uploaded',
      payload: { image_id: 'img_123' },
      retry_count: 0,
      triggered_at: '2024-01-01T00:00:00Z',
    };

    const mockMessage = {
      id: 'msg_123',
      body: queueMessage,
      timestamp: new Date(),
      ack: vi.fn(),
      retry: vi.fn(),
    };

    const batch = {
      queue: 'webhook-queue',
      messages: [mockMessage],
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    expect(deliverWebhook).toHaveBeenCalledWith(
      expect.anything(),
      mockWebhook,
      'image.uploaded',
      { image_id: 'img_123' },
      1
    );
    expect(mockMessage.ack).toHaveBeenCalled();
    expect(mockMessage.retry).not.toHaveBeenCalled();
  });

  it('should retry on first failure with 30s delay', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhook, deliverWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockResolvedValue(mockWebhook);
    (deliverWebhook as any).mockResolvedValue({
      success: false,
      status: 500,
      duration_ms: 100,
      error: 'Server error',
    });

    const queueMessage: WebhookQueueMessage = {
      webhook_id: 'wh_123',
      owner: 'user@example.com',
      event_type: 'image.uploaded',
      payload: { image_id: 'img_123' },
      retry_count: 0,
      triggered_at: '2024-01-01T00:00:00Z',
    };

    const mockMessage = {
      id: 'msg_123',
      body: queueMessage,
      timestamp: new Date(),
      ack: vi.fn(),
      retry: vi.fn(),
    };

    const batch = {
      queue: 'webhook-queue',
      messages: [mockMessage],
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    expect(mockMessage.retry).toHaveBeenCalledWith({ delaySeconds: 30 });
    expect(mockMessage.ack).not.toHaveBeenCalled();
  });

  it('should retry on second failure with 5min delay', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhook, deliverWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockResolvedValue(mockWebhook);
    (deliverWebhook as any).mockResolvedValue({
      success: false,
      status: 500,
      duration_ms: 100,
      error: 'Server error',
    });

    const queueMessage: WebhookQueueMessage = {
      webhook_id: 'wh_123',
      owner: 'user@example.com',
      event_type: 'image.uploaded',
      payload: { image_id: 'img_123' },
      retry_count: 1, // Second attempt
      triggered_at: '2024-01-01T00:00:00Z',
    };

    const mockMessage = {
      id: 'msg_123',
      body: queueMessage,
      timestamp: new Date(),
      ack: vi.fn(),
      retry: vi.fn(),
    };

    const batch = {
      queue: 'webhook-queue',
      messages: [mockMessage],
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    expect(mockMessage.retry).toHaveBeenCalledWith({ delaySeconds: 300 }); // 5 minutes
  });

  it('should retry on third failure with 30min delay', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhook, deliverWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockResolvedValue(mockWebhook);
    (deliverWebhook as any).mockResolvedValue({
      success: false,
      status: 500,
      duration_ms: 100,
      error: 'Server error',
    });

    const queueMessage: WebhookQueueMessage = {
      webhook_id: 'wh_123',
      owner: 'user@example.com',
      event_type: 'image.uploaded',
      payload: { image_id: 'img_123' },
      retry_count: 2, // Third attempt
      triggered_at: '2024-01-01T00:00:00Z',
    };

    const mockMessage = {
      id: 'msg_123',
      body: queueMessage,
      timestamp: new Date(),
      ack: vi.fn(),
      retry: vi.fn(),
    };

    const batch = {
      queue: 'webhook-queue',
      messages: [mockMessage],
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    expect(mockMessage.retry).toHaveBeenCalledWith({ delaySeconds: 1800 }); // 30 minutes
  });

  it('should give up after max retries (3)', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhook, deliverWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockResolvedValue(mockWebhook);
    (deliverWebhook as any).mockResolvedValue({
      success: false,
      status: 500,
      duration_ms: 100,
      error: 'Server error',
    });

    const queueMessage: WebhookQueueMessage = {
      webhook_id: 'wh_123',
      owner: 'user@example.com',
      event_type: 'image.uploaded',
      payload: { image_id: 'img_123' },
      retry_count: 3, // Max retries reached
      triggered_at: '2024-01-01T00:00:00Z',
    };

    const mockMessage = {
      id: 'msg_123',
      body: queueMessage,
      timestamp: new Date(),
      ack: vi.fn(),
      retry: vi.fn(),
    };

    const batch = {
      queue: 'webhook-queue',
      messages: [mockMessage],
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    expect(mockMessage.ack).toHaveBeenCalled(); // Give up
    expect(mockMessage.retry).not.toHaveBeenCalled();
  });

  it('should skip delivery for disabled webhooks', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'],
      description: null,
      secret: 'secret',
      enabled: 0, // Disabled
      failure_count: 10,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhook, deliverWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockResolvedValue(mockWebhook);

    const queueMessage: WebhookQueueMessage = {
      webhook_id: 'wh_123',
      owner: 'user@example.com',
      event_type: 'image.uploaded',
      payload: { image_id: 'img_123' },
      retry_count: 0,
      triggered_at: '2024-01-01T00:00:00Z',
    };

    const mockMessage = {
      id: 'msg_123',
      body: queueMessage,
      timestamp: new Date(),
      ack: vi.fn(),
      retry: vi.fn(),
    };

    const batch = {
      queue: 'webhook-queue',
      messages: [mockMessage],
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    expect(deliverWebhook).not.toHaveBeenCalled();
    expect(mockMessage.ack).toHaveBeenCalled();
  });

  it('should handle webhook not found error', async () => {
    const { getWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockRejectedValue(new Error('Webhook not found'));

    const queueMessage: WebhookQueueMessage = {
      webhook_id: 'wh_nonexistent',
      owner: 'user@example.com',
      event_type: 'image.uploaded',
      payload: { image_id: 'img_123' },
      retry_count: 0,
      triggered_at: '2024-01-01T00:00:00Z',
    };

    const mockMessage = {
      id: 'msg_123',
      body: queueMessage,
      timestamp: new Date(),
      ack: vi.fn(),
      retry: vi.fn(),
    };

    const batch = {
      queue: 'webhook-queue',
      messages: [mockMessage],
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    // Should retry (webhook might have been recreated)
    expect(mockMessage.retry).toHaveBeenCalledWith({ delaySeconds: 30 });
  });

  it('should process multiple messages in batch', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhook, deliverWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockResolvedValue(mockWebhook);
    (deliverWebhook as any).mockResolvedValue({
      success: true,
      status: 200,
      duration_ms: 123,
    });

    const mockMessages = [
      {
        id: 'msg_1',
        body: {
          webhook_id: 'wh_123',
          owner: 'user@example.com',
          event_type: 'image.uploaded',
          payload: { image_id: 'img_1' },
          retry_count: 0,
          triggered_at: '2024-01-01T00:00:00Z',
        } as WebhookQueueMessage,
        timestamp: new Date(),
        ack: vi.fn(),
        retry: vi.fn(),
      },
      {
        id: 'msg_2',
        body: {
          webhook_id: 'wh_123',
          owner: 'user@example.com',
          event_type: 'image.uploaded',
          payload: { image_id: 'img_2' },
          retry_count: 0,
          triggered_at: '2024-01-01T00:00:00Z',
        } as WebhookQueueMessage,
        timestamp: new Date(),
        ack: vi.fn(),
        retry: vi.fn(),
      },
      {
        id: 'msg_3',
        body: {
          webhook_id: 'wh_123',
          owner: 'user@example.com',
          event_type: 'image.uploaded',
          payload: { image_id: 'img_3' },
          retry_count: 0,
          triggered_at: '2024-01-01T00:00:00Z',
        } as WebhookQueueMessage,
        timestamp: new Date(),
        ack: vi.fn(),
        retry: vi.fn(),
      },
    ];

    const batch = {
      queue: 'webhook-queue',
      messages: mockMessages,
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    expect(deliverWebhook).toHaveBeenCalledTimes(3);
    expect(mockMessages[0].ack).toHaveBeenCalled();
    expect(mockMessages[1].ack).toHaveBeenCalled();
    expect(mockMessages[2].ack).toHaveBeenCalled();
  });

  it('should continue processing batch even if one message fails', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhook, deliverWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockResolvedValue(mockWebhook);

    // First message succeeds, second fails, third succeeds
    (deliverWebhook as any)
      .mockResolvedValueOnce({ success: true, status: 200, duration_ms: 100 })
      .mockResolvedValueOnce({ success: false, status: 500, duration_ms: 100, error: 'Error' })
      .mockResolvedValueOnce({ success: true, status: 200, duration_ms: 100 });

    const mockMessages = [
      {
        id: 'msg_1',
        body: {
          webhook_id: 'wh_123',
          owner: 'user@example.com',
          event_type: 'image.uploaded',
          payload: { image_id: 'img_1' },
          retry_count: 0,
          triggered_at: '2024-01-01T00:00:00Z',
        } as WebhookQueueMessage,
        timestamp: new Date(),
        ack: vi.fn(),
        retry: vi.fn(),
      },
      {
        id: 'msg_2',
        body: {
          webhook_id: 'wh_123',
          owner: 'user@example.com',
          event_type: 'image.uploaded',
          payload: { image_id: 'img_2' },
          retry_count: 0,
          triggered_at: '2024-01-01T00:00:00Z',
        } as WebhookQueueMessage,
        timestamp: new Date(),
        ack: vi.fn(),
        retry: vi.fn(),
      },
      {
        id: 'msg_3',
        body: {
          webhook_id: 'wh_123',
          owner: 'user@example.com',
          event_type: 'image.uploaded',
          payload: { image_id: 'img_3' },
          retry_count: 0,
          triggered_at: '2024-01-01T00:00:00Z',
        } as WebhookQueueMessage,
        timestamp: new Date(),
        ack: vi.fn(),
        retry: vi.fn(),
      },
    ];

    const batch = {
      queue: 'webhook-queue',
      messages: mockMessages,
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    expect(mockMessages[0].ack).toHaveBeenCalled();
    expect(mockMessages[1].retry).toHaveBeenCalled();
    expect(mockMessages[2].ack).toHaveBeenCalled();
  });

  it('should track attempt number correctly', async () => {
    const mockWebhook = {
      id: 'wh_123',
      owner: 'user@example.com',
      url: 'https://example.com/webhook',
      events: ['image.uploaded'],
      description: null,
      secret: 'secret',
      enabled: 1,
      failure_count: 0,
      last_triggered_at: null,
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z',
    };

    const { getWebhook, deliverWebhook } = await import('@/services/webhooks');
    (getWebhook as any).mockResolvedValue(mockWebhook);
    (deliverWebhook as any).mockResolvedValue({
      success: true,
      status: 200,
      duration_ms: 123,
    });

    const queueMessage: WebhookQueueMessage = {
      webhook_id: 'wh_123',
      owner: 'user@example.com',
      event_type: 'image.uploaded',
      payload: { image_id: 'img_123' },
      retry_count: 2, // Third attempt
      triggered_at: '2024-01-01T00:00:00Z',
    };

    const mockMessage = {
      id: 'msg_123',
      body: queueMessage,
      timestamp: new Date(),
      ack: vi.fn(),
      retry: vi.fn(),
    };

    const batch = {
      queue: 'webhook-queue',
      messages: [mockMessage],
    } as any;

    await handleWebhookQueue(batch, mockEnv);

    // retry_count: 2 means this is the 3rd attempt (0-indexed)
    expect(deliverWebhook).toHaveBeenCalledWith(
      expect.anything(),
      mockWebhook,
      'image.uploaded',
      { image_id: 'img_123' },
      3 // attempt = retry_count + 1
    );
  });
});
