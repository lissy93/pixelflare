/**
 * PixelFlare CDN - Security Validation
 *
 * Comprehensive input validation to prevent security vulnerabilities
 */

import {
  MAX_FILE_SIZE,
  MAX_FILENAME_LEN,
  ACCEPTED_IMAGE_TYPES,
  FILENAME_PATTERN,
  SLUG_PATTERN,
  PATH_TRAVERSAL_PATTERN,
  BLOCKED_FILENAME_PATTERNS,
  MAX_PATH_DEPTH,
  MAX_IMAGE_DIMENSION,
  MIN_IMAGE_DIMENSION,
  CONTENT_TYPE_DETECTION_SAMPLE_SIZE,
  IMAGE_MAGIC_BYTES,
} from '@pixflare/config';
import { ValidationError } from '@/lib/errors';

/**
 * Validate and sanitize filename to prevent path traversal and other attacks
 */
export function validateFilename(filename: string): string {
  if (!filename || filename.trim().length === 0) {
    throw new ValidationError('Filename cannot be empty');
  }

  // Check length
  if (filename.length > MAX_FILENAME_LEN) {
    throw new ValidationError(`Filename too long (max ${MAX_FILENAME_LEN} characters)`);
  }

  // Check for path traversal patterns
  if (PATH_TRAVERSAL_PATTERN.test(filename)) {
    throw new ValidationError('Invalid filename: path traversal detected');
  }

  // Check for blocked patterns
  for (const pattern of BLOCKED_FILENAME_PATTERNS) {
    if (pattern.test(filename)) {
      throw new ValidationError('Invalid filename: contains blocked pattern');
    }
  }

  // Check allowed characters
  if (!FILENAME_PATTERN.test(filename)) {
    throw new ValidationError('Invalid filename: contains disallowed characters');
  }

  // Normalize whitespace and remove leading/trailing spaces
  const sanitized = filename.trim().replace(/\s+/g, ' ');

  // Additional check: ensure no null bytes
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

  // Slugs must be lowercase alphanumeric with hyphens/underscores only
  if (!SLUG_PATTERN.test(slug)) {
    throw new ValidationError(
      'Invalid slug: must be lowercase alphanumeric with hyphens or underscores'
    );
  }

  // Prevent SQL injection patterns (belt and suspenders - Drizzle protects us)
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
 * Validate path depth to prevent directory traversal
 */
export function validatePathDepth(path: string): void {
  const depth = path.split('/').filter(Boolean).length;
  if (depth > MAX_PATH_DEPTH) {
    throw new ValidationError(`Path too deep (max ${MAX_PATH_DEPTH} levels)`);
  }
}

/**
 * Validate Content-Type header against allowed image types
 */
export function validateContentType(contentType: string | undefined): string {
  if (!contentType) {
    throw new ValidationError('Content-Type header is required');
  }

  // Extract base content type (ignore charset and other parameters)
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
 * Validate file size
 */
export function validateFileSize(size: number): void {
  if (size <= 0) {
    throw new ValidationError('File size must be greater than 0');
  }

  if (size > MAX_FILE_SIZE) {
    const maxSizeMB = Math.round(MAX_FILE_SIZE / (1024 * 1024));
    throw new ValidationError(`File too large (max ${maxSizeMB}MB)`);
  }
}

/**
 * Validate image dimensions
 */
export function validateImageDimensions(width: number, height: number): void {
  if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
    throw new ValidationError(
      `Image dimensions too small (min ${MIN_IMAGE_DIMENSION}x${MIN_IMAGE_DIMENSION}px)`
    );
  }

  if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    throw new ValidationError(
      `Image dimensions too large (max ${MAX_IMAGE_DIMENSION}x${MAX_IMAGE_DIMENSION}px)`
    );
  }
}

/**
 * Verify file magic bytes match the declared content type
 * This prevents users from uploading malicious files disguised as images
 */
export function verifyImageMagicBytes(buffer: ArrayBuffer, declaredType: string): boolean {
  const bytes = new Uint8Array(buffer);

  // Check magic bytes based on content type
  switch (declaredType) {
    case 'image/jpeg':
      // eslint-disable-next-line security/detect-object-injection -- Array index from loop counter
      return IMAGE_MAGIC_BYTES['image/jpeg'].every((byte, i) => bytes[i] === byte);

    case 'image/png':
      // eslint-disable-next-line security/detect-object-injection -- Array index from loop counter
      return IMAGE_MAGIC_BYTES['image/png'].every((byte, i) => bytes[i] === byte);

    case 'image/gif':
      // eslint-disable-next-line security/detect-object-injection -- Array index from loop counter
      return IMAGE_MAGIC_BYTES['image/gif'].every((byte, i) => bytes[i] === byte);

    case 'image/webp':
      // eslint-disable-next-line security/detect-object-injection -- Array index from loop counter
      return IMAGE_MAGIC_BYTES['image/webp'].every((byte, i) => bytes[i] === byte);

    case 'image/svg+xml': {
      // SVG is XML, check for < character
      const text = new TextDecoder().decode(bytes.slice(0, CONTENT_TYPE_DETECTION_SAMPLE_SIZE));
      return text.trim().startsWith('<') && text.toLowerCase().includes('svg');
    }

    // For other types, we'll trust the Content-Type (browser validation)
    default:
      return true;
  }
}

/**
 * Sanitize user-provided text to prevent XSS
 * Note: We're using JSON responses which escape by default, but this adds defense in depth
 */
export function sanitizeText(text: string, maxLength = 1000): string {
  if (!text) {
    return '';
  }

  // Truncate if too long
  let sanitized = text.slice(0, maxLength);

  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '');

  // Trim whitespace
  sanitized = sanitized.trim();

  // Remove any HTML/script tags (defense in depth)
  sanitized = sanitized.replace(/<[^>]*>/g, '');

  return sanitized;
}

/**
 * Validate URL to prevent SSRF attacks
 */
export function validateURL(url: string): URL {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    throw new ValidationError('Invalid URL format');
  }

  // Only allow http and https protocols
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError('Invalid URL protocol (only http/https allowed)');
  }

  // Prevent localhost/private IP ranges (SSRF prevention)
  const hostname = parsed.hostname.toLowerCase();

  // Block localhost
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
    throw new ValidationError('Cannot fetch from localhost');
  }

  // Block private IP ranges
  const privateIPPatterns = [
    /^10\./,
    /^172\.(1[6-9]|2\d|3[01])\./,
    /^192\.168\./,
    /^169\.254\./, // Link-local
    /^fc00:/i, // IPv6 private
  ];

  for (const pattern of privateIPPatterns) {
    if (pattern.test(hostname)) {
      throw new ValidationError('Cannot fetch from private IP addresses');
    }
  }

  return parsed;
}

/**
 * Validate email format (basic check)
 */
export function validateEmail(email: string): string {
  const sanitized = email.trim().toLowerCase();

  // Basic email format check
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(sanitized)) {
    throw new ValidationError('Invalid email format');
  }

  // Check length
  if (sanitized.length > 254) {
    throw new ValidationError('Email too long');
  }

  return sanitized;
}
