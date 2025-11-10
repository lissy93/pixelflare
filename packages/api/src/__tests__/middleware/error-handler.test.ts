/**
 * Tests for error handler middleware
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { errorHandler } from '@/middleware/error-handler';
import {
  ValidationError,
  NotFoundError,
  InternalError,
  RateLimitError,
} from '@/lib/errors';
import type { Context } from 'hono';

describe('errorHandler middleware', () => {
  let mockContext: any;
  let mockLogger: any;

  beforeEach(() => {
    mockLogger = {
      error: vi.fn(),
      warn: vi.fn(),
      info: vi.fn(),
      debug: vi.fn(),
    };

    mockContext = {
      get: vi.fn((key: string) => {
        if (key === 'logger') return mockLogger;
        return undefined;
      }),
      json: vi.fn((data, status) => ({ data, status })),
      req: {
        path: '/test',
        method: 'GET',
      },
    };
  });

  it('should handle ValidationError (400)', async () => {
    const error = new ValidationError('Invalid input', { field: 'email' });

    const response = await errorHandler(error, mockContext as any);

    expect(mockLogger.warn).toHaveBeenCalledWith(
      'Client error',
      expect.objectContaining({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      })
    );
    expect(mockContext.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: { field: 'email' },
      }),
      400
    );
  });

  it('should handle NotFoundError (404)', async () => {
    const error = new NotFoundError('Resource not found');

    const response = await errorHandler(error, mockContext as any);

    expect(mockLogger.warn).toHaveBeenCalled();
    expect(mockContext.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'NOT_FOUND',
        message: 'Resource not found',
      }),
      404
    );
  });

  it('should handle RateLimitError (429)', async () => {
    const error = new RateLimitError();

    await errorHandler(error, mockContext as any);

    expect(mockLogger.warn).toHaveBeenCalled();
    expect(mockContext.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'RATE_LIMIT_EXCEEDED',
      }),
      429
    );
  });

  it('should handle InternalError (500)', async () => {
    const error = new InternalError('Something went wrong');

    await errorHandler(error, mockContext as any);

    expect(mockLogger.error).toHaveBeenCalledWith(
      'Internal server error',
      error,
      expect.objectContaining({
        statusCode: 500,
      })
    );
    expect(mockContext.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'INTERNAL_ERROR',
      }),
      500
    );
  });

  it('should convert unknown errors to InternalError', async () => {
    const error = new Error('Unexpected error');

    await errorHandler(error, mockContext as any);

    expect(mockLogger.error).toHaveBeenCalled();
    expect(mockContext.json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'INTERNAL_ERROR',
      }),
      500
    );
  });
});
