/**
 * Tests for security validation functions
 */

import { describe, it, expect } from 'vitest';
import { ValidationError } from '@/lib/errors';
import {
  validateFilename,
  validateSlug,
  validateContentType,
  sanitizeText,
} from '@/lib/security-validation';

describe('security-validation', () => {
  describe('validateFilename', () => {
    it('should accept valid filenames', () => {
      expect(validateFilename('image.jpg')).toBe('image.jpg');
      expect(validateFilename('my-photo_2024.png')).toBe('my-photo_2024.png');
      expect(validateFilename('test file.webp')).toBe('test file.webp');
    });

    it('should reject empty filenames', () => {
      expect(() => validateFilename('')).toThrow(ValidationError);
      expect(() => validateFilename('   ')).toThrow(ValidationError);
    });

    it('should reject filenames that are too long', () => {
      const longName = 'a'.repeat(200) + '.jpg';
      expect(() => validateFilename(longName)).toThrow('Filename too long');
    });

    it('should reject path traversal attempts', () => {
      expect(() => validateFilename('../etc/passwd')).toThrow('path traversal');
      expect(() => validateFilename('..\\windows\\system32')).toThrow('path traversal');
      expect(() => validateFilename('test/../secret.txt')).toThrow('path traversal');
    });

    it('should reject executable file extensions', () => {
      expect(() => validateFilename('malware.exe')).toThrow('blocked pattern');
      expect(() => validateFilename('script.sh')).toThrow('blocked pattern');
      expect(() => validateFilename('batch.bat')).toThrow('blocked pattern');
    });

    it('should reject hidden files', () => {
      expect(() => validateFilename('.htaccess')).toThrow('blocked pattern');
      expect(() => validateFilename('.env')).toThrow('blocked pattern');
    });

    it('should reject filenames with null bytes', () => {
      // Null bytes are caught by the character validation (disallowed characters)
      expect(() => validateFilename('test\0.jpg')).toThrow(ValidationError);
    });

    it('should normalize whitespace', () => {
      expect(validateFilename('  test   file  .jpg  ')).toBe('test file .jpg');
    });
  });

  describe('validateSlug', () => {
    it('should accept valid slugs', () => {
      expect(validateSlug('my-album')).toBe('my-album');
      expect(validateSlug('test_123')).toBe('test_123');
      expect(validateSlug('a')).toBe('a');
    });

    it('should reject invalid slug characters', () => {
      expect(() => validateSlug('My Album')).toThrow('lowercase alphanumeric');
      expect(() => validateSlug('test@album')).toThrow('lowercase alphanumeric');
      expect(() => validateSlug('test.album')).toThrow('lowercase alphanumeric');
    });

    it('should reject SQL injection patterns', () => {
      // These are caught by various validation checks
      expect(() => validateSlug('test;delete')).toThrow(ValidationError);
      expect(() => validateSlug('test--drop')).toThrow(ValidationError);
      // SQL keywords are also blocked
      expect(() => validateSlug('union')).toThrow('disallowed patterns');
      expect(() => validateSlug('select')).toThrow('disallowed patterns');
    });

    it('should enforce length limits', () => {
      const longSlug = 'a'.repeat(100);
      expect(() => validateSlug(longSlug, 50)).toThrow('too long');
    });
  });

  describe('validateContentType', () => {
    it('should accept valid image content types', () => {
      expect(validateContentType('image/jpeg')).toBe('image/jpeg');
      expect(validateContentType('image/png')).toBe('image/png');
      expect(validateContentType('image/webp')).toBe('image/webp');
    });

    it('should handle content type with charset', () => {
      expect(validateContentType('image/jpeg; charset=utf-8')).toBe('image/jpeg');
    });

    it('should reject invalid content types', () => {
      expect(() => validateContentType('application/pdf')).toThrow('Invalid content type');
      expect(() => validateContentType('text/html')).toThrow('Invalid content type');
    });

    it('should reject missing content type', () => {
      expect(() => validateContentType(undefined)).toThrow('Content-Type header is required');
    });
  });

  describe('sanitizeText', () => {
    it('should preserve normal text', () => {
      expect(sanitizeText('Hello World')).toBe('Hello World');
      expect(sanitizeText('Test 123')).toBe('Test 123');
    });

    it('should remove HTML tags', () => {
      // Tags are removed but content is preserved (sanitized)
      expect(sanitizeText('<script>alert("xss")</script>')).toBe('alert("xss")');
      expect(sanitizeText('Hello <b>World</b>')).toBe('Hello World');
      // Empty tags result in empty string
      expect(sanitizeText('<script></script>')).toBe('');
    });

    it('should remove null bytes', () => {
      expect(sanitizeText('test\0string')).toBe('teststring');
    });

    it('should trim whitespace', () => {
      expect(sanitizeText('  test  ')).toBe('test');
    });

    it('should truncate long text', () => {
      const longText = 'a'.repeat(2000);
      expect(sanitizeText(longText, 100).length).toBe(100);
    });

    it('should handle empty strings', () => {
      expect(sanitizeText('')).toBe('');
      expect(sanitizeText('   ')).toBe('');
    });
  });
});
