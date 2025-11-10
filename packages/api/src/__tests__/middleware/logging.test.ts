/**
 * Tests for logging middleware
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loggingMiddleware, getLogger } from '@/middleware/logging';
import type { Context } from 'hono';

describe('logging middleware', () => {
  let mockContext: any;
  let mockNext: any;

  beforeEach(() => {
    mockNext = vi.fn();
    mockContext = {
      get: vi.fn((key: string) => {
        if (key === 'logger') return mockContext._logger;
        if (key === 'auth') return { owner: 'user@example.com' };
        return undefined;
      }),
      set: vi.fn((key, value) => {
        if (key === 'logger') mockContext._logger = value;
      }),
      header: vi.fn(),
      req: {
        header: vi.fn((name: string) => {
          if (name === 'X-Request-ID') return 'test-request-id';
          return undefined;
        }),
        method: 'GET',
        path: '/test',
      },
      res: {
        status: 200,
      },
      env: {
        ENV: 'development',
      },
    };
  });

  describe('loggingMiddleware', () => {
    it('should create a logger and attach to context', async () => {
      await loggingMiddleware(mockContext as any, mockNext);

      expect(mockContext.set).toHaveBeenCalledWith('logger', expect.any(Object));
      expect(mockNext).toHaveBeenCalled();
    });

    it('should use existing request ID from header', async () => {
      await loggingMiddleware(mockContext as any, mockNext);

      expect(mockContext.req.header).toHaveBeenCalledWith('X-Request-ID');
    });

    it('should generate request ID if not provided', async () => {
      mockContext.req.header = vi.fn(() => undefined);

      await loggingMiddleware(mockContext as any, mockNext);

      expect(mockContext.set).toHaveBeenCalledWith('logger', expect.any(Object));
    });

    it('should call next middleware', async () => {
      await loggingMiddleware(mockContext as any, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should handle errors from next middleware', async () => {
      mockNext.mockRejectedValue(new Error('Test error'));

      await expect(loggingMiddleware(mockContext as any, mockNext)).rejects.toThrow('Test error');
    });
  });

  describe('getLogger', () => {
    it('should retrieve logger from context', () => {
      const mockLogger = { info: vi.fn(), error: vi.fn() };
      mockContext._logger = mockLogger;

      const logger = getLogger(mockContext);

      expect(logger).toBe(mockLogger);
    });

    it('should return undefined if no logger in context', () => {
      mockContext.get = vi.fn(() => undefined);

      const logger = getLogger(mockContext);

      expect(logger).toBeUndefined();
    });
  });
});
