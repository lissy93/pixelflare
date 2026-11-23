/**
 * Tests for error handling classes
 */

import { describe, it, expect } from 'vitest';
import {
  ApiError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  InternalError,
  ServiceUnavailableError,
  isTransientDatabaseError,
  isOperationalError,
  toApiError,
} from '@/lib/errors';

describe('ApiError', () => {
  it('should create an ApiError with all properties', () => {
    const error = new ApiError('Test error', 400, 'TEST_ERROR', { field: 'value' });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('Test error');
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('TEST_ERROR');
    expect(error.details).toEqual({ field: 'value' });
    expect(error.isOperational).toBe(true);
  });

  it('should serialize to JSON correctly', () => {
    const error = new ApiError('Test error', 400, 'TEST_ERROR', { field: 'value' });
    const json = error.toJSON();

    expect(json).toEqual({
      code: 'TEST_ERROR',
      message: 'Test error',
      details: { field: 'value' },
    });
  });

  it('should serialize to JSON without details if not provided', () => {
    const error = new ApiError('Test error', 400, 'TEST_ERROR');
    const json = error.toJSON();

    expect(json).toEqual({
      code: 'TEST_ERROR',
      message: 'Test error',
    });
  });
});

describe('ValidationError', () => {
  it('should create a 400 error', () => {
    const error = new ValidationError('Invalid input', { field: 'email' });

    expect(error).toBeInstanceOf(ApiError);
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('Invalid input');
    expect(error.details).toEqual({ field: 'email' });
  });
});

describe('UnauthorizedError', () => {
  it('should create a 401 error with default message', () => {
    const error = new UnauthorizedError();

    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('UNAUTHORIZED');
    expect(error.message).toBe('Authentication required');
  });

  it('should create a 401 error with custom message', () => {
    const error = new UnauthorizedError('Invalid token');

    expect(error.message).toBe('Invalid token');
  });
});

describe('ForbiddenError', () => {
  it('should create a 403 error with default message', () => {
    const error = new ForbiddenError();

    expect(error.statusCode).toBe(403);
    expect(error.code).toBe('FORBIDDEN');
    expect(error.message).toBe('Insufficient permissions');
  });
});

describe('NotFoundError', () => {
  it('should create a 404 error with default message', () => {
    const error = new NotFoundError();

    expect(error.statusCode).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
    expect(error.message).toBe('Resource not found');
  });

  it('should create a 404 error with custom message', () => {
    const error = new NotFoundError('Image not found');

    expect(error.message).toBe('Image not found');
  });
});

describe('ConflictError', () => {
  it('should create a 409 error', () => {
    const error = new ConflictError('Album already exists');

    expect(error.statusCode).toBe(409);
    expect(error.code).toBe('CONFLICT');
    expect(error.message).toBe('Album already exists');
  });
});

describe('RateLimitError', () => {
  it('should create a 429 error with default message', () => {
    const error = new RateLimitError();

    expect(error.statusCode).toBe(429);
    expect(error.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(error.message).toBe('Rate limit exceeded');
  });
});

describe('InternalError', () => {
  it('should create a 500 error with default message', () => {
    const error = new InternalError();

    expect(error.statusCode).toBe(500);
    expect(error.code).toBe('INTERNAL_ERROR');
    expect(error.message).toBe('An unexpected error occurred');
    expect(error.isOperational).toBe(false);
  });

  it('should preserve original error stack', () => {
    const originalError = new Error('Original error');
    const error = new InternalError('Wrapped error', undefined, originalError);

    expect(error.stack).toBe(originalError.stack);
  });
});

describe('isOperationalError', () => {
  it('should return true for operational errors', () => {
    const error = new ValidationError('Invalid input');
    expect(isOperationalError(error)).toBe(true);
  });

  it('should return false for non-operational errors', () => {
    const error = new InternalError();
    expect(isOperationalError(error)).toBe(false);
  });

  it('should return false for standard errors', () => {
    const error = new Error('Standard error');
    expect(isOperationalError(error)).toBe(false);
  });
});

describe('toApiError', () => {
  it('should return ApiError as-is', () => {
    const error = new ValidationError('Invalid input');
    const result = toApiError(error);

    expect(result).toBe(error);
  });

  it('should wrap Error in InternalError', () => {
    const error = new Error('Something broke');
    const result = toApiError(error);

    expect(result).toBeInstanceOf(InternalError);
    expect(result.message).toBe('An unexpected error occurred');
  });

  it('should wrap unknown values in InternalError', () => {
    const result = toApiError('string error');

    expect(result).toBeInstanceOf(InternalError);
    expect(result.message).toBe('string error');
  });

  it('should turn an overloaded database into a 503, even when drizzle wraps it', () => {
    const d1Error = new Error(
      'D1_ERROR: D1 DB is overloaded. Too many resources consumed within a 10 second window.'
    );
    const wrapped = new Error('Failed query: select * from users', { cause: d1Error });

    for (const error of [d1Error, wrapped]) {
      const result = toApiError(error);
      expect(result).toBeInstanceOf(ServiceUnavailableError);
      expect(result.statusCode).toBe(503);
    }
  });
});

describe('isTransientDatabaseError', () => {
  it('should spot passing D1 failures', () => {
    expect(isTransientDatabaseError(new Error('D1_ERROR: Network connection lost.'))).toBe(true);
  });

  it('should ignore database errors that a retry would not fix', () => {
    const error = new Error('Failed query', { cause: new Error('D1_ERROR: no such table: x') });

    expect(isTransientDatabaseError(error)).toBe(false);
  });
});
