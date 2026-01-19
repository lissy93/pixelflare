/**
 * Tests for rate limiting functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { checkUploadRateLimit, checkCdnRateLimit, clearRateLimitCache } from '@/lib/rate-limit';

describe('rate limit', () => {
  let mockKV: any;

  beforeEach(() => {
    mockKV = {
      get: vi.fn(),
      put: vi.fn(),
    };
    vi.clearAllMocks();
    // Clear the in-memory rate limit cache before each test
    clearRateLimitCache();
  });

  describe('checkUploadRateLimit', () => {
    it('should allow request when no prior requests exist', async () => {
      mockKV.get.mockResolvedValue(null);

      const result = await checkUploadRateLimit(mockKV, 'user@example.com', 10, 60000);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9);
      expect(mockKV.put).toHaveBeenCalled();
    });

    it('should allow request when within rate limit', async () => {
      const now = Date.now();
      mockKV.get.mockResolvedValue({
        count: 5,
        resetAt: now + 30000, // 30 seconds in future
      });

      const result = await checkUploadRateLimit(mockKV, 'user@example.com', 10, 60000);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
    });

    it('should deny request when rate limit exceeded', async () => {
      const now = Date.now();
      mockKV.get.mockResolvedValue({
        count: 10,
        resetAt: now + 30000,
      });

      const result = await checkUploadRateLimit(mockKV, 'user@example.com', 10, 60000);

      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      expect(result.resetAt).toBeDefined();
    });

    it('should reset counter when window has expired', async () => {
      const pastTime = Date.now() - 10000; // 10 seconds ago
      mockKV.get.mockResolvedValue({
        count: 10,
        resetAt: pastTime,
      });

      const result = await checkUploadRateLimit(mockKV, 'user@example.com', 10, 60000);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9);
    });

    it('should handle KV get errors gracefully with fail-open', async () => {
      mockKV.get.mockRejectedValue(new Error('KV error'));

      // With fail-open behavior, KV errors should allow the request through
      const result = await checkUploadRateLimit(mockKV, 'user@example.com', 10, 60000);

      expect(result.allowed).toBe(true);
      expect(result.limit).toBe(10);
      // Request is allowed to maintain availability
    });

    it('should handle missing data as new request', async () => {
      mockKV.get.mockResolvedValue(null);

      const result = await checkUploadRateLimit(mockKV, 'user@example.com', 10, 60000);

      // Should treat as new request
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9);
    });
  });

  describe('checkCdnRateLimit', () => {
    it('should allow request when no prior requests exist', async () => {
      mockKV.get.mockResolvedValue(null);

      const result = await checkCdnRateLimit(mockKV, '1.2.3.4', 100, 60000);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(99);
    });

    it('should allow request when within rate limit', async () => {
      const now = Date.now();
      mockKV.get.mockResolvedValue({
        count: 50,
        resetAt: now + 30000,
      });

      const result = await checkCdnRateLimit(mockKV, '1.2.3.4', 100, 60000);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(49);
    });

    it('should deny request when rate limit exceeded', async () => {
      const now = Date.now();
      mockKV.get.mockResolvedValue({
        count: 100,
        resetAt: now + 30000,
      });

      const result = await checkCdnRateLimit(mockKV, '1.2.3.4', 100, 60000);

      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('should use IP address as key', async () => {
      mockKV.get.mockResolvedValue(null);

      await checkCdnRateLimit(mockKV, '1.2.3.4', 100, 60000);

      expect(mockKV.get).toHaveBeenCalledWith(
        expect.stringContaining('1.2.3.4'),
        expect.objectContaining({ type: 'json' })
      );
    });
  });
});
