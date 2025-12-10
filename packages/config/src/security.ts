/**
 * Security configuration and constraints
 * Note: HTTP headers moved to ./headers.ts
 */

// Re-export security headers for backwards compatibility
export { SECURITY_HEADERS, CSP_API, CSP_CDN, CSP_AUTHJS, HSTS_HEADER } from './headers.js';

/**
 * Rate limiting configuration
 */

/** Rate limit window in milliseconds (1 minute) */
export const RATE_LIMIT_WINDOW_MS = 60 * 1000;

/** Maximum requests per window for CDN delivery */
export const RATE_LIMIT_CDN_MAX = 1000;

/**
 * Input validation patterns for security
 */

/** Pattern to detect path traversal attempts */
export const PATH_TRAVERSAL_PATTERN = /\.\.|\/\.\.|\.\/|\\|%2e%2e|%252e%252e|%2f|%5c/gi;

/** Maximum allowed path depth */
export const MAX_PATH_DEPTH = 5;

/** Blocked filename patterns for security */
export const BLOCKED_FILENAME_PATTERNS = [
  /^\./, // Hidden files
  /\.(exe|bat|cmd|sh|ps1|scr|com|pif)$/i, // Executable files
  /\.\./g, // Path traversal
  /__proto__|constructor|prototype/i, // Prototype pollution
] as const;

/**
 * Content validation
 */

/** Number of bytes to read for content type detection */
export const CONTENT_TYPE_DETECTION_SAMPLE_SIZE = 100;

/** Maximum allowed dimensions for image uploads (width or height in pixels) */
export const MAX_IMAGE_DIMENSION = 50000;

/** Minimum allowed dimensions for image uploads */
export const MIN_IMAGE_DIMENSION = 1;

/** Magic bytes for image type validation */
export const IMAGE_MAGIC_BYTES = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'image/gif': [0x47, 0x49, 0x46],
  'image/webp': [0x52, 0x49, 0x46, 0x46], // RIFF
  'image/avif': [0x00, 0x00, 0x00], // ftyp
} as const;
