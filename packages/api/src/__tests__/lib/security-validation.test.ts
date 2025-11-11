/**
 * Tests for security validation functions
 */

import { describe, it, expect } from 'vitest';
import { ValidationError } from '@/lib/errors';
import {
  validateFilename,
  validateSlug,
  validatePathDepth,
  validateContentType,
  validateFileSize,
  validateImageDimensions,
  verifyImageMagicBytes,
  sanitizeText,
  validateURL,
  validateEmail,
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

  describe('validatePathDepth', () => {
    it('should accept valid path depths', () => {
      expect(() => validatePathDepth('a/b/c')).not.toThrow();
      expect(() => validatePathDepth('owner/album/file')).not.toThrow();
    });

    it('should reject paths that are too deep', () => {
      const deepPath = 'a/b/c/d/e/f/g/h/i/j';
      expect(() => validatePathDepth(deepPath)).toThrow('too deep');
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

  describe('validateFileSize', () => {
    it('should accept valid file sizes', () => {
      expect(() => validateFileSize(1024)).not.toThrow();
      expect(() => validateFileSize(50 * 1024 * 1024)).not.toThrow();
    });

    it('should reject zero or negative sizes', () => {
      expect(() => validateFileSize(0)).toThrow('must be greater than 0');
      expect(() => validateFileSize(-1)).toThrow('must be greater than 0');
    });

    it('should reject files that are too large', () => {
      const tooLarge = 200 * 1024 * 1024; // 200MB
      expect(() => validateFileSize(tooLarge)).toThrow('File too large');
    });
  });

  describe('validateImageDimensions', () => {
    it('should accept valid dimensions', () => {
      expect(() => validateImageDimensions(800, 600)).not.toThrow();
      expect(() => validateImageDimensions(4000, 3000)).not.toThrow();
    });

    it('should reject dimensions that are too small', () => {
      expect(() => validateImageDimensions(0, 100)).toThrow('too small');
      expect(() => validateImageDimensions(100, 0)).toThrow('too small');
    });

    it('should reject dimensions that are too large', () => {
      expect(() => validateImageDimensions(100000, 100)).toThrow('too large');
      expect(() => validateImageDimensions(100, 100000)).toThrow('too large');
    });
  });

  describe('verifyImageMagicBytes', () => {
    it('should verify JPEG magic bytes', () => {
      const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
      expect(verifyImageMagicBytes(jpegBytes.buffer, 'image/jpeg')).toBe(true);
    });

    it('should verify PNG magic bytes', () => {
      const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
      expect(verifyImageMagicBytes(pngBytes.buffer, 'image/png')).toBe(true);
    });

    it('should verify GIF magic bytes', () => {
      const gifBytes = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
      expect(verifyImageMagicBytes(gifBytes.buffer, 'image/gif')).toBe(true);
    });

    it('should reject incorrect magic bytes', () => {
      const wrongBytes = new Uint8Array([0x00, 0x00, 0x00, 0x00]);
      expect(verifyImageMagicBytes(wrongBytes.buffer, 'image/jpeg')).toBe(false);
    });

    it('should verify SVG content', () => {
      const svgText = '<svg xmlns="http://www.w3.org/2000/svg">';
      const svgBytes = new TextEncoder().encode(svgText);
      expect(verifyImageMagicBytes(svgBytes.buffer as ArrayBuffer, 'image/svg+xml')).toBe(true);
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

  describe('validateURL', () => {
    it('should accept valid HTTP URLs', () => {
      const url = validateURL('https://example.com/image.jpg');
      expect(url.href).toContain('example.com');
    });

    it('should reject invalid URL formats', () => {
      expect(() => validateURL('not a url')).toThrow('Invalid URL format');
      expect(() => validateURL('ftp://example.com')).toThrow('Invalid URL protocol');
    });

    it('should reject localhost URLs (SSRF prevention)', () => {
      expect(() => validateURL('http://localhost:3000')).toThrow('Cannot fetch from localhost');
      expect(() => validateURL('http://127.0.0.1')).toThrow('Cannot fetch from localhost');
    });

    it('should reject private IP ranges (SSRF prevention)', () => {
      expect(() => validateURL('http://10.0.0.1')).toThrow('private IP addresses');
      expect(() => validateURL('http://192.168.1.1')).toThrow('private IP addresses');
      expect(() => validateURL('http://172.16.0.1')).toThrow('private IP addresses');
    });
  });

  describe('validateEmail', () => {
    it('should accept valid email addresses', () => {
      expect(validateEmail('user@example.com')).toBe('user@example.com');
      expect(validateEmail('test.user+tag@domain.co.uk')).toBe('test.user+tag@domain.co.uk');
    });

    it('should normalize email to lowercase', () => {
      expect(validateEmail('USER@EXAMPLE.COM')).toBe('user@example.com');
    });

    it('should reject invalid email formats', () => {
      expect(() => validateEmail('notanemail')).toThrow('Invalid email format');
      expect(() => validateEmail('missing@domain')).toThrow('Invalid email format');
      expect(() => validateEmail('@domain.com')).toThrow('Invalid email format');
    });

    it('should reject emails that are too long', () => {
      const longEmail = 'a'.repeat(250) + '@example.com';
      expect(() => validateEmail(longEmail)).toThrow('Email too long');
    });
  });
});
