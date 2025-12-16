/**
 * API configuration
 * For the API settings, relating to logging, rate limiting and API keys
 */

/**
 * Rate limiting
 */

// Maximum uploads allowed in burst window per IP
export const RATE_LIMIT_UPLOAD_BURST = 10;

// Burst window duration in milliseconds
export const RATE_LIMIT_UPLOAD_WINDOW_MS = 60_000; // 1 minute

// Maximum uploads per day per user
export const RATE_LIMIT_UPLOAD_DAILY = 1000;

// Maximum variant misses per minute per IP (CDN)
export const RATE_LIMIT_CDN_VARIANT_MISS = 100;

// Maximum public endpoint requests per minute per IP
export const RATE_LIMIT_PUBLIC_ENDPOINT = 60;

// Public endpoint rate limit window in milliseconds
export const RATE_LIMIT_PUBLIC_ENDPOINT_WINDOW_MS = 60_000; // 1 minute

// Minimum TTL for rate limit buckets in seconds
export const RATE_LIMIT_MIN_TTL_SECONDS = 60;

/**
 * API key configuration
 */

// Prefix for API keys
export const API_KEY_PREFIX = 'pxf_';

// Length of API key (characters after prefix)
export const API_KEY_LENGTH = 32;

// Maximum API key expiration in days
export const MAX_API_KEY_EXPIRATION_DAYS = 365;

// Max len for API key names
export const MAX_API_KEY_NAME_LENGTH = 100;

/**
 * ID generation
 */

// Default length for generated random IDs
export const DEFAULT_RANDOM_ID_LENGTH = 16;

/**
 * Time constants
 */
export const MS_PER_SECOND = 1000;
export const MS_PER_MINUTE = 60 * MS_PER_SECOND;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;
export const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Logging configuration
 */

// Length of request ID shown in logs
export const LOG_REQUEST_ID_LENGTH = 8;

// Threshold for slow request warning in milliseconds
export const SLOW_REQUEST_THRESHOLD_MS = 1000;

