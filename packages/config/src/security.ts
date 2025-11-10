/**
 * Security configuration and constraints
 */

/**
 * Security headers configuration
 */
export const SECURITY_HEADERS = {
  /** Prevent MIME type sniffing */
  'X-Content-Type-Options': 'nosniff',
  /** Prevent clickjacking */
  'X-Frame-Options': 'DENY',
  /** Enable XSS protection */
  'X-XSS-Protection': '1; mode=block',
  /** Referrer policy for privacy */
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  /** Permissions policy */
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
} as const;

/**
 * Content Security Policy for API responses
 */
export const CSP_API = [
  "default-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
].join('; ');

/**
 * Content Security Policy for CDN image delivery
 */
export const CSP_CDN = [
  "default-src 'none'",
  "img-src 'self'",
  "style-src 'unsafe-inline'", // For inline SVG styles
  "frame-ancestors 'none'",
].join('; ');

/**
 * HSTS (Strict-Transport-Security) configuration
 */
export const HSTS_HEADER = 'max-age=31536000; includeSubDomains; preload';

/**
 * Rate limiting configuration
 */

/** Rate limit window in milliseconds (1 minute) */
export const RATE_LIMIT_WINDOW_MS = 60 * 1000;

/** Maximum requests per window for uploads */
export const RATE_LIMIT_UPLOAD_MAX = 10;

/** Maximum requests per window for API endpoints */
export const RATE_LIMIT_API_MAX = 100;

/** Maximum requests per window for CDN delivery */
export const RATE_LIMIT_CDN_MAX = 1000;

/**
 * Token bucket rate limiting for uploads
 */
export const UPLOAD_RATE_LIMIT = {
  /** Tokens added per second */
  tokensPerSecond: 1,
  /** Maximum token capacity */
  capacity: 10,
  /** Cost per upload operation */
  costPerUpload: 1,
} as const;

/**
 * Authentication configuration
 */

/** JWT token expiration time in seconds (30 days) */
export const JWT_EXPIRATION_SECONDS = 30 * 24 * 60 * 60;

/**
 * Cleanup and maintenance
 */

/** Age in milliseconds before soft-deleted images are permanently deleted (24 hours) */
export const SOFT_DELETE_RETENTION_MS = 24 * 60 * 60 * 1000;

/** Maximum age for temporary upload URLs (1 hour) */
export const UPLOAD_URL_EXPIRATION_MS = 60 * 60 * 1000;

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

/** Maximum allowed dimensions for image uploads (width or height in pixels) */
export const MAX_IMAGE_DIMENSION = 50000;

/** Minimum allowed dimensions for image uploads */
export const MIN_IMAGE_DIMENSION = 1;

/** Magic bytes for image type validation */
export const IMAGE_MAGIC_BYTES = {
  'image/jpeg': [0xFF, 0xD8, 0xFF],
  'image/png': [0x89, 0x50, 0x4E, 0x47],
  'image/gif': [0x47, 0x49, 0x46],
  'image/webp': [0x52, 0x49, 0x46, 0x46], // RIFF
  'image/avif': [0x00, 0x00, 0x00], // ftyp
} as const;

/**
 * CORS configuration
 */

/** Allowed origins pattern for API CORS */
export const CORS_ALLOWED_ORIGINS = /^https?:\/\/(localhost|[\w-]+\.[\w-]+\.[\w-]+)$/;

/** Maximum age for CORS preflight cache (24 hours) */
export const CORS_MAX_AGE_SECONDS = 24 * 60 * 60;
