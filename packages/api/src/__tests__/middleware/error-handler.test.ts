/**
 * Tests for error handler middleware
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ValidationError, NotFoundError, InternalError, RateLimitError } from '@/lib/errors';
import { errorHandler } from '@/middleware/error-handler';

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

  it('should handle ValidationError (400)', () => {
    const error = new ValidationError('Invalid input', { field: 'email' });

    errorHandler(error, mockContext);

    expect(mockLogger.warn).toHaveBeenCalledWith(
      'Client error',
      expect.objectContaining({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      })
    );
    expect(mockContext.json).toHaveBeenCalledWith(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: { field: 'email' },
        },
      },
      400
    );
  });

  it('should handle NotFoundError (404)', () => {
    const error = new NotFoundError('Resource not found');

    errorHandler(error, mockContext);

    expect(mockLogger.warn).toHaveBeenCalled();
    expect(mockContext.json).toHaveBeenCalledWith(
      {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Resource not found',
        },
      },
      404
    );
  });

  it('should handle RateLimitError (429)', () => {
    const error = new RateLimitError();

    errorHandler(error, mockContext);

    expect(mockLogger.warn).toHaveBeenCalled();
    expect(mockContext.json).toHaveBeenCalledWith(
      {
        success: false,
        error: expect.objectContaining({
          code: 'RATE_LIMIT_EXCEEDED',
        }),
      },
      429
    );
  });

  it('should handle InternalError (500)', () => {
    const error = new InternalError('Something went wrong');

    errorHandler(error, mockContext);

    expect(mockLogger.error).toHaveBeenCalledWith(
      'Internal server error',
      error,
      expect.objectContaining({
        statusCode: 500,
      })
    );
    expect(mockContext.json).toHaveBeenCalledWith(
      {
        success: false,
        error: expect.objectContaining({
          code: 'INTERNAL_ERROR',
        }),
      },
      500
    );
  });

  it('should convert unknown errors to InternalError', () => {
    const error = new Error('Unexpected error');

    errorHandler(error, mockContext);

    expect(mockLogger.error).toHaveBeenCalled();
    expect(mockContext.json).toHaveBeenCalledWith(
      {
        success: false,
        error: expect.objectContaining({
          code: 'INTERNAL_ERROR',
        }),
      },
      500
    );
  });
});
