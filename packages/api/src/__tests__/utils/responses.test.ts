/**
 * Tests for response utility functions
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { unauthorized } from '@/lib/errors';

describe('response helpers', () => {
  let mockContext: any;

  beforeEach(() => {
    mockContext = {
      json: vi.fn((data, status) => ({ data, status })),
    };
  });

  describe('unauthorized', () => {
    it('should return 401 error response', () => {
      unauthorized(mockContext);
      expect(mockContext.json).toHaveBeenCalledWith(
        { code: 'UNAUTHORIZED', message: 'Authentication required' },
        401
      );
    });

    it('should use custom message', () => {
      unauthorized(mockContext, 'Custom message');
      expect(mockContext.json).toHaveBeenCalledWith(
        { code: 'UNAUTHORIZED', message: 'Custom message' },
        401
      );
    });
  });
});
