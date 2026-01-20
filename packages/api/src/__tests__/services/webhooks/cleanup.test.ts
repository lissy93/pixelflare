/**
 * Tests for webhook cleanup service
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createMockDb } from '@/__tests__/utils/test-helpers';
import { cleanupOldDeliveries, getCleanupStats, CLEANUP_CONFIG } from '@/services/webhooks/cleanup';

describe('webhook cleanup', () => {
  let mockDb: ReturnType<typeof createMockDb>;

  beforeEach(() => {
    mockDb = createMockDb();
    vi.clearAllMocks();
  });

  describe('cleanupOldDeliveries', () => {
    it('should delete old delivery records', async () => {
      // Mock the delete query to return 150 records in first batch, then 0
      let callCount = 0;
      (mockDb as any).delete = vi.fn().mockReturnValue({
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockImplementation(() => {
          callCount++;
          if (callCount === 1) {
            // First batch: full batch size
            return Promise.resolve(
              Array(CLEANUP_CONFIG.BATCH_SIZE)
                .fill(null)
                .map((_, i) => ({ id: `whd_${i}` }))
            );
          }
          // Second batch: empty (done)
          return Promise.resolve([]);
        }),
      });

      const deletedCount = await cleanupOldDeliveries(mockDb);

      expect(deletedCount).toBe(CLEANUP_CONFIG.BATCH_SIZE);
      expect(mockDb.delete).toHaveBeenCalledTimes(2); // Two batches
    });

    it('should delete records in batches', async () => {
      let callCount = 0;
      (mockDb as any).delete = vi.fn().mockReturnValue({
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockImplementation(() => {
          callCount++;
          if (callCount <= 3) {
            // First 3 batches: full batch size
            return Promise.resolve(
              Array(CLEANUP_CONFIG.BATCH_SIZE)
                .fill(null)
                .map((_, i) => ({ id: `whd_${callCount}_${i}` }))
            );
          }
          // Fourth batch: partial
          return Promise.resolve(
            Array(250)
              .fill(null)
              .map((_, i) => ({ id: `whd_4_${i}` }))
          );
        }),
      });

      const deletedCount = await cleanupOldDeliveries(mockDb);

      expect(deletedCount).toBe(CLEANUP_CONFIG.BATCH_SIZE * 3 + 250);
      expect(mockDb.delete).toHaveBeenCalledTimes(4); // Four batches
    });

    it('should handle no records to delete', async () => {
      (mockDb as any).delete = vi.fn().mockReturnValue({
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockResolvedValue([]),
      });

      const deletedCount = await cleanupOldDeliveries(mockDb);

      expect(deletedCount).toBe(0);
      expect(mockDb.delete).toHaveBeenCalledTimes(1);
    });

    it('should handle database errors', async () => {
      (mockDb as any).delete = vi.fn().mockReturnValue({
        where: vi.fn().mockReturnThis(),
        returning: vi.fn().mockRejectedValue(new Error('Database error')),
      });

      await expect(cleanupOldDeliveries(mockDb)).rejects.toThrow('Database error');
    });

    it('should delete records older than retention period', async () => {
      let capturedCutoffDate: string | undefined;
      (mockDb as any).delete = vi.fn().mockReturnValue({
        where: vi.fn().mockImplementation((condition: any) => {
          // Capture the cutoff date from the where clause
          capturedCutoffDate = condition?.toString();
          return {
            returning: vi.fn().mockResolvedValue([]),
          };
        }),
      });

      await cleanupOldDeliveries(mockDb);

      // Verify where clause was called with a date condition
      expect(mockDb.delete).toHaveBeenCalled();
      expect(capturedCutoffDate).toBeDefined();
    });
  });

  describe('getCleanupStats', () => {
    it('should return cleanup statistics', async () => {
      let callCount = 0;
      (mockDb as any).select = vi.fn(() => {
        callCount++;
        const result = callCount === 1 ? [{ count: 5000 }] : [{ count: 2500 }];
        return {
          from: vi.fn().mockReturnThis(),
          where: vi.fn(() => Promise.resolve(result)),
          then: vi.fn((cb: any) => Promise.resolve(result).then(cb)),
        };
      });

      const stats = await getCleanupStats(mockDb);

      expect(stats).toEqual({
        total_records: 5000,
        old_records: 2500,
        retention_days: CLEANUP_CONFIG.RETENTION_DAYS,
      });
    });

    it('should handle empty database', async () => {
      (mockDb as any).select = vi.fn(() => ({
        from: vi.fn().mockReturnThis(),
        where: vi.fn(() => Promise.resolve([{ count: 0 }])),
        then: vi.fn((cb: any) => Promise.resolve([{ count: 0 }]).then(cb)),
      }));

      const stats = await getCleanupStats(mockDb);

      expect(stats).toEqual({
        total_records: 0,
        old_records: 0,
        retention_days: CLEANUP_CONFIG.RETENTION_DAYS,
      });
    });

    it('should handle missing count in result', async () => {
      (mockDb as any).select = vi.fn(() => ({
        from: vi.fn().mockReturnThis(),
        where: vi.fn(() => Promise.resolve([])),
        then: vi.fn((cb: any) => Promise.resolve([]).then(cb)),
      }));

      const stats = await getCleanupStats(mockDb);

      expect(stats).toEqual({
        total_records: 0,
        old_records: 0,
        retention_days: CLEANUP_CONFIG.RETENTION_DAYS,
      });
    });
  });

  describe('CLEANUP_CONFIG', () => {
    it('should have reasonable retention period', () => {
      expect(CLEANUP_CONFIG.RETENTION_DAYS).toBeGreaterThan(0);
      expect(CLEANUP_CONFIG.RETENTION_DAYS).toBeLessThanOrEqual(90); // Max 90 days seems reasonable
    });

    it('should have reasonable batch size', () => {
      expect(CLEANUP_CONFIG.BATCH_SIZE).toBeGreaterThan(0);
      expect(CLEANUP_CONFIG.BATCH_SIZE).toBeLessThanOrEqual(10000); // Not too large
    });
  });
});
