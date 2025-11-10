/**
 * Tests for database utilities
 */

import { describe, it, expect } from 'vitest';
import { isUniqueConstraintError, isForeignKeyError } from '@/lib/db';

describe('database utilities', () => {
  describe('isUniqueConstraintError', () => {
    it('should return true for unique constraint errors', () => {
      const error = new Error('UNIQUE constraint failed: table.column');
      expect(isUniqueConstraintError(error)).toBe(true);
    });

    it('should return false for other errors', () => {
      const error = new Error('Some other error');
      expect(isUniqueConstraintError(error)).toBe(false);
    });

    it('should return false for non-Error objects', () => {
      expect(isUniqueConstraintError('string error')).toBe(false);
      expect(isUniqueConstraintError(null)).toBe(false);
      expect(isUniqueConstraintError(undefined)).toBe(false);
    });
  });

  describe('isForeignKeyError', () => {
    it('should return true for foreign key errors', () => {
      const error = new Error('FOREIGN KEY constraint failed');
      expect(isForeignKeyError(error)).toBe(true);
    });

    it('should return false for other errors', () => {
      const error = new Error('Some other error');
      expect(isForeignKeyError(error)).toBe(false);
    });

    it('should return false for non-Error objects', () => {
      expect(isForeignKeyError('string error')).toBe(false);
      expect(isForeignKeyError({})).toBe(false);
    });
  });
});
