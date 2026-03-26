/**
 * Pixelflare CDN - Security Validation
 *
 * Input validation to prevent security vulnerabilities
 */

import {
  MAX_FILENAME_LEN,
  ACCEPTED_IMAGE_TYPES,
  FILENAME_PATTERN,
  SLUG_PATTERN,
  PATH_TRAVERSAL_PATTERN,
  BLOCKED_FILENAME_PATTERNS,
} from '@pixflare/config';
import { ValidationError } from '@/lib/errors';

/**
 * Validate and sanitize filename to prevent path traversal and other attacks
 */
export function validateFilename(filename: string): string {
  if (!filename || filename.trim().length === 0) {
    throw new ValidationError('Filename cannot be empty');
  }

  if (filename.length > MAX_FILENAME_LEN) {
    throw new ValidationError(`Filename too long (max ${MAX_FILENAME_LEN} characters)`);
  }

  if (PATH_TRAVERSAL_PATTERN.test(filename)) {
    throw new ValidationError('Invalid filename: path traversal detected');
  }

  for (const pattern of BLOCKED_FILENAME_PATTERNS) {
    if (pattern.test(filename)) {
      throw new ValidationError('Invalid filename: contains blocked pattern');
    }
  }

  if (!FILENAME_PATTERN.test(filename)) {
    throw new ValidationError('Invalid filename: contains disallowed characters');
  }

  const sanitized = filename.trim().replace(/\s+/g, ' ');

  if (sanitized.includes('\0')) {
    throw new ValidationError('Invalid filename: contains null bytes');
  }

  return sanitized;
}

/**
 * Validate slug (album names, tags, etc.) to prevent injection attacks
 */
export function validateSlug(slug: string, maxLength = 50): string {
  if (!slug || slug.trim().length === 0) {
    throw new ValidationError('Slug cannot be empty');
  }

  if (slug.length > maxLength) {
    throw new ValidationError(`Slug too long (max ${maxLength} characters)`);
  }

  if (!SLUG_PATTERN.test(slug)) {
    throw new ValidationError(
      'Invalid slug: must be lowercase alphanumeric with hyphens or underscores'
    );
  }

  // Belt and suspenders — Drizzle parameterization already protects against SQL injection
  if (
    slug.includes('--') ||
    slug.includes(';') ||
    /union|select|insert|update|delete|drop|create|alter/i.test(slug)
  ) {
    throw new ValidationError('Invalid slug: contains disallowed patterns');
  }

  return slug;
}

/**
 * Validate Content-Type header against allowed image types
 */
export function validateContentType(contentType: string | undefined): string {
  if (!contentType) {
    throw new ValidationError('Content-Type header is required');
  }

  const baseType = contentType.split(';')[0].trim().toLowerCase();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (!ACCEPTED_IMAGE_TYPES.includes(baseType as any)) {
    throw new ValidationError(
      `Invalid content type: ${baseType}. Allowed types: ${ACCEPTED_IMAGE_TYPES.join(', ')}`
    );
  }

  return baseType;
}

/**
 * Sanitize user-provided text to prevent XSS
 * JSON responses escape by default, but this adds defense in depth
 */
export function sanitizeText(text: string, maxLength = 1000): string {
  if (!text) return '';

  let sanitized = text.slice(0, maxLength);
  sanitized = sanitized.replace(/\0/g, '');
  sanitized = sanitized.trim();
  sanitized = sanitized.replace(/<[^>]*>/g, '');

  return sanitized;
}
