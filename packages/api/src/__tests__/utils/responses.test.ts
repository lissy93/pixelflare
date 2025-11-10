/**
 * Tests for response utility functions
 */

import { describe, it, expect, vi } from 'vitest';
import {
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  payloadTooLarge,
  unsupportedMediaType,
  tooManyRequests,
  internalError,
  parseJsonBody,
  validateRequired,
} from '@/utils/responses';

describe('response helpers', () => {
  let mockContext: any;

  beforeEach(() => {
    mockContext = {
      json: vi.fn((data, status) => ({ data, status })),
    };
  });

  describe('badRequest', () => {
    it('should return 400 error response', () => {
      const response = badRequest(mockContext, 'Invalid input');

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'INVALID_REQUEST',
          message: 'Invalid input',
        }),
        400
      );
    });

    it('should include details when provided', () => {
      const response = badRequest(mockContext, 'Invalid input', { field: 'email' });

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          details: { field: 'email' },
        }),
        400
      );
    });
  });

  describe('unauthorized', () => {
    it('should return 401 error response with default message', () => {
      unauthorized(mockContext);

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        }),
        401
      );
    });

    it('should return 401 error response with custom message', () => {
      unauthorized(mockContext, 'Invalid token');

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Invalid token',
        }),
        401
      );
    });
  });

  describe('forbidden', () => {
    it('should return 403 error response', () => {
      forbidden(mockContext);

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'FORBIDDEN',
        }),
        403
      );
    });
  });

  describe('notFound', () => {
    it('should return 404 error response with default message', () => {
      notFound(mockContext);

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'NOT_FOUND',
          message: 'Resource not found',
        }),
        404
      );
    });

    it('should return 404 error response with custom message', () => {
      notFound(mockContext, 'Image not found');

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Image not found',
        }),
        404
      );
    });
  });

  describe('conflict', () => {
    it('should return 409 error response', () => {
      conflict(mockContext, 'Resource already exists');

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'CONFLICT',
          message: 'Resource already exists',
        }),
        409
      );
    });
  });

  describe('payloadTooLarge', () => {
    it('should return 413 error response', () => {
      payloadTooLarge(mockContext);

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'FILE_TOO_LARGE',
        }),
        413
      );
    });
  });

  describe('unsupportedMediaType', () => {
    it('should return 415 error response', () => {
      unsupportedMediaType(mockContext);

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'INVALID_FILE_TYPE',
        }),
        415
      );
    });
  });

  describe('tooManyRequests', () => {
    it('should return 429 error response', () => {
      tooManyRequests(mockContext);

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'RATE_LIMITED',
        }),
        429
      );
    });
  });

  describe('internalError', () => {
    it('should return 500 error response', () => {
      internalError(mockContext);

      expect(mockContext.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'INTERNAL_ERROR',
        }),
        500
      );
    });
  });

  describe('parseJsonBody', () => {
    it('should parse valid JSON', async () => {
      const mockCtx = {
        req: {
          json: vi.fn().mockResolvedValue({ name: 'test' }),
        },
      };

      const result = await parseJsonBody(mockCtx as any);

      expect(result).toEqual({ name: 'test' });
    });

    it('should return null for invalid JSON', async () => {
      const mockCtx = {
        req: {
          json: vi.fn().mockRejectedValue(new Error('Invalid JSON')),
        },
      };

      const result = await parseJsonBody(mockCtx as any);

      expect(result).toBeNull();
    });
  });

  describe('validateRequired', () => {
    it('should pass validation when all fields present', () => {
      const obj = { name: 'test', email: 'test@example.com' };
      const result = validateRequired(obj, ['name', 'email']);

      expect(result.valid).toBe(true);
      expect(result.missing).toEqual([]);
    });

    it('should fail validation when fields missing', () => {
      const obj = { name: 'test' };
      const result = validateRequired(obj, ['name', 'email']);

      expect(result.valid).toBe(false);
      expect(result.missing).toContain('email');
    });

    it('should detect null values as missing', () => {
      const obj = { name: 'test', email: null };
      const result = validateRequired(obj, ['name', 'email']);

      expect(result.valid).toBe(false);
      expect(result.missing).toContain('email');
    });

    it('should detect undefined values as missing', () => {
      const obj = { name: 'test', email: undefined };
      const result = validateRequired(obj, ['name', 'email']);

      expect(result.valid).toBe(false);
      expect(result.missing).toContain('email');
    });

    it('should detect empty strings as missing', () => {
      const obj = { name: 'test', email: '' };
      const result = validateRequired(obj, ['name', 'email']);

      expect(result.valid).toBe(false);
      expect(result.missing).toContain('email');
    });

    it('should pass when checking empty array of fields', () => {
      const obj = { name: 'test' };
      const result = validateRequired(obj, []);

      expect(result.valid).toBe(true);
      expect(result.missing).toEqual([]);
    });
  });
});
