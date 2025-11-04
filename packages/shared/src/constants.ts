/**
 * PixelFlare CDN - Shared Constants
 *
 * Configurable defaults that can be overridden via environment variables.
 */

// Variant presets - these are the only allowed image transformations
export const VARIANT_PRESETS = [
  'w128',
  'w256',
  'w512',
  'w1024',
  'w1536',
  'w2048',
  'thumb',
  'og-image',
] as const;

export type VariantPreset = typeof VARIANT_PRESETS[number];

// Default variant served when no variant is specified
export const DEFAULT_VARIANT: VariantPreset = 'w1024';

// File and content limits
export const MAX_FILENAME_LEN = 128;
export const MAX_TAGS_PER_IMAGE = 20;
export const MAX_UPLOAD_BYTES = 100_000_000; // 100MB
export const MAX_TAG_LENGTH = 50;
export const MAX_ALBUM_SLUG_LENGTH = 50;
export const MAX_ALBUM_TITLE_LENGTH = 100;
export const MAX_ALBUM_DESCRIPTION_LENGTH = 500;
export const MAX_ALT_TEXT_LENGTH = 500;
export const MAX_OWNER_SLUG_LENGTH = 50;

// Pagination defaults
export const DEFAULT_PAGE_LIMIT = 50;
export const MAX_PAGE_LIMIT = 100;

// Short ID length (for image short URLs)
export const SHORT_ID_LENGTH = 6;

// Allowed characters for slugs
export const SLUG_PATTERN = /^[a-z0-9-_]+$/;
export const OWNER_SLUG_PATTERN = /^[a-z0-9-_]+$/;
export const FILENAME_PATTERN = /^[a-zA-Z0-9-_. ]+$/;

// Accepted image MIME types
export const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
  'image/heic',
  'image/heif',
] as const;

export type AcceptedImageType = typeof ACCEPTED_IMAGE_TYPES[number];

// Default album for images without an album
export const DEFAULT_ALBUM = 'images';

// Rate limiting (requests per window)
export const RATE_LIMIT_UPLOAD_BURST = 10; // 10 uploads in burst window
export const RATE_LIMIT_UPLOAD_WINDOW_MS = 60_000; // 1 minute
export const RATE_LIMIT_UPLOAD_DAILY = 1000; // 1000 uploads per day
export const RATE_LIMIT_CDN_VARIANT_MISS = 100; // 100 variant misses per minute per IP

// Cache control headers
export const CACHE_CONTROL_IMMUTABLE = 'public, max-age=31536000, immutable';
export const CACHE_CONTROL_PRIVATE = 'private, no-store';

// API key settings
export const API_KEY_PREFIX = 'pxf_';
export const API_KEY_LENGTH = 32; // characters after prefix

// Variant configuration mapping
export const VARIANT_CONFIG: Record<VariantPreset, {
  width?: number;
  height?: number;
  fit?: 'scale-down' | 'contain' | 'cover' | 'crop' | 'pad';
  description: string;
}> = {
  'w128': { width: 128, fit: 'scale-down', description: 'Max width 128px' },
  'w256': { width: 256, fit: 'scale-down', description: 'Max width 256px' },
  'w512': { width: 512, fit: 'scale-down', description: 'Max width 512px' },
  'w1024': { width: 1024, fit: 'scale-down', description: 'Max width 1024px' },
  'w1536': { width: 1536, fit: 'scale-down', description: 'Max width 1536px' },
  'w2048': { width: 2048, fit: 'scale-down', description: 'Max width 2048px' },
  'thumb': { width: 128, height: 128, fit: 'cover', description: 'Square thumbnail 128×128' },
  'og-image': { width: 1200, height: 630, fit: 'cover', description: 'Social media card 1200×630' },
};

// HTTP status codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  MOVED_PERMANENTLY: 301,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  NOT_IMPLEMENTED: 501,
  SERVICE_UNAVAILABLE: 503,
} as const;

// Error codes for API responses
export const ERROR_CODES = {
  INVALID_REQUEST: 'INVALID_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_VARIANT: 'INVALID_VARIANT',
  TURNSTILE_FAILED: 'TURNSTILE_FAILED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = typeof ERROR_CODES[keyof typeof ERROR_CODES];
