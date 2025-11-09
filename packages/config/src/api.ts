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
