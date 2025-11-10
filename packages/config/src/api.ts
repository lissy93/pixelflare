/**
 * API configuration
 */

/**
 * Rate limiting
 */

/** Maximum uploads allowed in burst window */
export const RATE_LIMIT_UPLOAD_BURST = 10;

/** Burst window duration in milliseconds (1 minute) */
export const RATE_LIMIT_UPLOAD_WINDOW_MS = 60_000;

/** Maximum uploads per day */
export const RATE_LIMIT_UPLOAD_DAILY = 1000;

/** Maximum variant misses per minute per IP (CDN) */
export const RATE_LIMIT_CDN_VARIANT_MISS = 100;

/**
 * API key configuration
 */

/** Prefix for API keys */
export const API_KEY_PREFIX = 'pxf_';

/** Length of API key (characters after prefix) */
export const API_KEY_LENGTH = 32;

/** Maximum API key expiration in days */
export const MAX_API_KEY_EXPIRATION_DAYS = 365;

/**
 * Logging configuration
 */

/** Threshold for slow request warning in milliseconds */
export const SLOW_REQUEST_THRESHOLD_MS = 1000;

/**
 * Rate limiting
 */

/** Minimum TTL for rate limit buckets in seconds */
export const RATE_LIMIT_MIN_TTL_SECONDS = 60;
