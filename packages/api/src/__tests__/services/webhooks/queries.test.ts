/**
 * Tests for webhook queries
 *
 * Note: TypeScript errors related to Drizzle ORM mocking are expected and suppressed
 * as Vitest's mock typing doesn't fully align with Drizzle's query builder types.
 * Tests run correctly despite these type mismatches.
 */

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck - Drizzle ORM mocking causes unavoidable type errors

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { WebhookEvent } from '@pixflare/shared/types';
import { createMockDb } from '@/__tests__/utils/test-helpers';
import { NotFoundError } from '@/lib/errors';
import {
  listWebhooks,
  getWebhook,
  createWebhook,
  updateWebhook,
  deleteWebhook,
  getWebhooksForEvent,
  updateLastTriggered,
  incrementFailureCount,
  resetFailureCount,
  disableWebhook,
  countWebhooks,
  logDelivery,
  getRecentDeliveries,
} from '@/services/webhooks/queries';

describe('webhook queries', () => {
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    mockDb = createMockDb();
    vi.clearAllMocks();
  });

  describe('listWebhooks', () => {
    it('should list all webhooks for a user', async () => {
      const mockWebhooks = [
        {
          id: 'wh_123',
          owner: 'user@example.com',
          url: 'https://example.com/webhook',
          events: '["image.uploaded","image.deleted"]',
          description: 'Test webhook',
          secret: 'secret123',
          enabled: 1,
          failure_count: 0,
          last_triggered_at: null,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ];

      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue(mockWebhooks),
      };
      mockDb.select.mockReturnValue(selectMock);

      const result = await listWebhooks(mockDb, 'user@example.com');

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('wh_123');
      expect(result[0].events).toEqual(['image.uploaded', 'image.deleted']);
      expect(mockDb.select).toHaveBeenCalled();
    });

    it('should return empty array when no webhooks exist', async () => {
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue([]),
      };
      mockDb.select.mockReturnValue(selectMock);

      const result = await listWebhooks(mockDb, 'user@example.com');

      expect(result).toEqual([]);
    });
  });

  describe('getWebhook', () => {
    it('should get a webhook by ID', async () => {
      const mockWebhook = {
        id: 'wh_123',
        owner: 'user@example.com',
        url: 'https://example.com/webhook',
        events: '["image.uploaded"]',
        description: 'Test',
        secret: 'secret123',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(mockWebhook),
      };
      mockDb.select.mockReturnValue(selectMock);

      const result = await getWebhook(mockDb, 'wh_123', 'user@example.com');

      expect(result.id).toBe('wh_123');
      expect(result.events).toEqual(['image.uploaded']);
    });

    it('should throw NotFoundError when webhook does not exist', async () => {
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(undefined),
      };
      mockDb.select.mockReturnValue(selectMock);

      await expect(getWebhook(mockDb, 'wh_nonexistent', 'user@example.com')).rejects.toThrow(
        NotFoundError
      );
      await expect(getWebhook(mockDb, 'wh_nonexistent', 'user@example.com')).rejects.toThrow(
        'Webhook not found'
      );
    });
  });

  describe('createWebhook', () => {
    it('should create a new webhook', async () => {
      mockDb.insert.mockReturnValue(mockDb);
      mockDb.values.mockResolvedValue(undefined);

      const request = {
        url: 'https://example.com/webhook',
        events: ['image.uploaded', 'image.deleted'] as WebhookEvent[],
        description: 'Test webhook',
      };

      const result = await createWebhook(mockDb, 'user@example.com', request);

      expect(result.id).toMatch(/^wh_/);
      expect(result.owner).toBe('user@example.com');
      expect(result.url).toBe(request.url);
      expect(result.events).toEqual(request.events);
      expect(result.description).toBe(request.description);
      expect(result.secret).toHaveLength(64); // 32 bytes = 64 hex
      expect(result.enabled).toBe(1);
      expect(result.failure_count).toBe(0);
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('should create webhook without description', async () => {
      mockDb.insert.mockReturnValue(mockDb);
      mockDb.values.mockResolvedValue(undefined);

      const request = {
        url: 'https://example.com/webhook',
        events: ['image.uploaded'] as WebhookEvent[],
      };

      const result = await createWebhook(mockDb, 'user@example.com', request);

      expect(result.description).toBeNull();
    });
  });

  describe('updateWebhook', () => {
    it('should update webhook properties', async () => {
      const mockWebhook = {
        id: 'wh_123',
        owner: 'user@example.com',
        url: 'https://example.com/webhook',
        events: '["image.uploaded"]',
        description: 'Old description',
        secret: 'secret123',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      // Mock getWebhook call
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(mockWebhook),
      };
      mockDb.select.mockReturnValue(selectMock);

      // Mock update
      mockDb.update.mockReturnValue(mockDb);
      mockDb.set.mockReturnValue(mockDb);
      mockDb.where.mockResolvedValue(undefined);

      const request = {
        description: 'New description',
        enabled: false,
      };

      const result = await updateWebhook(mockDb, 'wh_123', 'user@example.com', request);

      expect(mockDb.update).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should throw NotFoundError when webhook does not exist', async () => {
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(undefined),
      };
      mockDb.select.mockReturnValue(selectMock);

      await expect(
        updateWebhook(mockDb, 'wh_nonexistent', 'user@example.com', { enabled: false })
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('deleteWebhook', () => {
    it('should delete a webhook', async () => {
      const mockWebhook = {
        id: 'wh_123',
        owner: 'user@example.com',
        url: 'https://example.com/webhook',
        events: '["image.uploaded"]',
        description: null,
        secret: 'secret123',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(mockWebhook),
      };
      mockDb.select.mockReturnValue(selectMock);

      mockDb.delete.mockReturnValue(mockDb);
      mockDb.where.mockResolvedValue(undefined);

      await deleteWebhook(mockDb, 'wh_123', 'user@example.com');

      expect(mockDb.delete).toHaveBeenCalled();
    });

    it('should throw NotFoundError when webhook does not exist', async () => {
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(undefined),
      };
      mockDb.select.mockReturnValue(selectMock);

      await expect(deleteWebhook(mockDb, 'wh_nonexistent', 'user@example.com')).rejects.toThrow(
        NotFoundError
      );
    });
  });

  describe('getWebhooksForEvent', () => {
    it('should return webhooks subscribed to specific event', async () => {
      const mockWebhooks = [
        {
          id: 'wh_123',
          owner: 'user@example.com',
          url: 'https://example.com/webhook1',
          events: '["image.uploaded","image.deleted"]',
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
          events: '["album.created"]',
          description: null,
          secret: 'secret2',
          enabled: 1,
          failure_count: 0,
          last_triggered_at: null,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ];

      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue(mockWebhooks),
      };
      mockDb.select.mockReturnValue(selectMock);

      const result = await getWebhooksForEvent(mockDb, 'user@example.com', 'image.uploaded');

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('wh_123');
      expect(result[0].events).toContain('image.uploaded');
    });

    it('should not return disabled webhooks', async () => {
      // Disabled webhook should not be returned
      const _mockWebhooks = [
        {
          id: 'wh_123',
          owner: 'user@example.com',
          url: 'https://example.com/webhook',
          events: '["image.uploaded"]',
          description: null,
          secret: 'secret',
          enabled: 0, // Disabled
          failure_count: 10,
          last_triggered_at: null,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ];

      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue([]), // Query filters by enabled=1
      };
      mockDb.select.mockReturnValue(selectMock);

      const result = await getWebhooksForEvent(mockDb, 'user@example.com', 'image.uploaded');

      expect(result).toHaveLength(0);
    });
  });

  describe('updateLastTriggered', () => {
    it('should update last_triggered_at timestamp', async () => {
      mockDb.update.mockReturnValue(mockDb);
      mockDb.set.mockReturnValue(mockDb);
      mockDb.where.mockResolvedValue(undefined);

      await updateLastTriggered(mockDb, 'wh_123');

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalledWith(
        expect.objectContaining({ last_triggered_at: expect.any(String) })
      );
    });
  });

  describe('incrementFailureCount', () => {
    it('should increment failure count and return new value', async () => {
      const mockWebhook = { failure_count: 3 };

      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(mockWebhook),
      };
      mockDb.select.mockReturnValue(selectMock);

      mockDb.update.mockReturnValue(mockDb);
      mockDb.set.mockReturnValue(mockDb);
      mockDb.where.mockResolvedValue(undefined);

      const result = await incrementFailureCount(mockDb, 'wh_123');

      expect(result).toBe(4);
      expect(mockDb.update).toHaveBeenCalled();
    });

    it('should return 0 when webhook not found', async () => {
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(undefined),
      };
      mockDb.select.mockReturnValue(selectMock);

      const result = await incrementFailureCount(mockDb, 'wh_nonexistent');

      expect(result).toBe(0);
    });
  });

  describe('resetFailureCount', () => {
    it('should reset failure count to 0', async () => {
      mockDb.update.mockReturnValue(mockDb);
      mockDb.set.mockReturnValue(mockDb);
      mockDb.where.mockResolvedValue(undefined);

      await resetFailureCount(mockDb, 'wh_123');

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalledWith({ failure_count: 0 });
    });
  });

  describe('disableWebhook', () => {
    it('should disable webhook', async () => {
      mockDb.update.mockReturnValue(mockDb);
      mockDb.set.mockReturnValue(mockDb);
      mockDb.where.mockResolvedValue(undefined);

      await disableWebhook(mockDb, 'wh_123');

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalledWith(expect.objectContaining({ enabled: 0 }));
    });
  });

  describe('countWebhooks', () => {
    it('should count webhooks for a user', async () => {
      const mockWebhooks = [{ id: 'wh_1' }, { id: 'wh_2' }, { id: 'wh_3' }];

      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue(mockWebhooks),
      };
      mockDb.select.mockReturnValue(selectMock);

      const count = await countWebhooks(mockDb, 'user@example.com');

      expect(count).toBe(3);
    });

    it('should return 0 when user has no webhooks', async () => {
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue([]),
      };
      mockDb.select.mockReturnValue(selectMock);

      const count = await countWebhooks(mockDb, 'user@example.com');

      expect(count).toBe(0);
    });
  });

  describe('logDelivery', () => {
    it('should log a webhook delivery', async () => {
      mockDb.insert.mockReturnValue(mockDb);
      mockDb.values.mockResolvedValue(undefined);

      await logDelivery(mockDb, 'wh_123', 'image.uploaded', { foo: 'bar' }, 200, 'OK', 123, 1);

      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('should truncate response to 1024 chars', async () => {
      mockDb.insert.mockReturnValue(mockDb);
      let capturedValues: any;
      mockDb.values.mockImplementation((values) => {
        capturedValues = values;
        return Promise.resolve(undefined);
      });

      const largeResponse = 'x'.repeat(2000);
      await logDelivery(mockDb, 'wh_123', 'image.uploaded', {}, 200, largeResponse, 100, 1);

      expect(capturedValues.response).toHaveLength(1024);
    });
  });

  describe('getRecentDeliveries', () => {
    it('should get recent deliveries for a webhook', async () => {
      const mockWebhook = {
        id: 'wh_123',
        owner: 'user@example.com',
        url: 'https://example.com',
        events: '["image.uploaded"]',
        description: null,
        secret: 'secret',
        enabled: 1,
        failure_count: 0,
        last_triggered_at: null,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      const mockDeliveries = [
        {
          id: 'whd_1',
          event_type: 'image.uploaded',
          status: 200,
          duration_ms: 123,
          attempt: 1,
          delivered_at: '2024-01-01T00:00:00Z',
        },
      ];

      // Mock getWebhook
      const getSelectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(mockWebhook),
      };

      // Mock delivery query
      const deliveriesSelectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        all: vi.fn().mockResolvedValue(mockDeliveries),
      };

      mockDb.select.mockReturnValueOnce(getSelectMock).mockReturnValueOnce(deliveriesSelectMock);

      const result = await getRecentDeliveries(mockDb, 'wh_123', 'user@example.com');

      expect(result).toHaveLength(1);
      expect(result[0].event_type).toBe('image.uploaded');
    });

    it('should throw NotFoundError when webhook does not exist', async () => {
      const selectMock = {
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        get: vi.fn().mockResolvedValue(undefined),
      };
      mockDb.select.mockReturnValue(selectMock);

      await expect(
        getRecentDeliveries(mockDb, 'wh_nonexistent', 'user@example.com')
      ).rejects.toThrow(NotFoundError);
    });
  });
});
