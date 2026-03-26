/**
 * API configuration
 * For the API settings, relating to logging, rate limiting and API keys
 */

/**
 * Rate limiting - Centralized Configuration
 * Single source of truth for all rate limiting across the application
 */

/**
 * Core rate limit configuration structure
 * Provides base limits, multipliers, and specific endpoint configurations
 */
export const RATE_LIMITS = {
  /**
   * Base limits per minute for different request types
   * These are multiplied by plan and scope multipliers
   */
  defaults: {
    authenticated: 1000, // Base limit for authenticated API endpoints
    public: 60, // Base limit for public unauthenticated endpoints
  },

  /**
   * Scope multipliers - Applied on top of plan multipliers
   * READ scope gets 2x to support monitoring/dashboards
   * WRITE scope gets 1x (base rate)
   * ADMIN scope gets 1x (no special treatment)
   */
  scopeMultipliers: {
    read: 2,
    write: 1,
    admin: 1,
  },

  /**
   * Plan tier multipliers
   * FREE: 1x base rate
   * STARTER: 10x base rate
   * PRO: 100x base rate
   */
  planMultipliers: {
    free: 1,
    starter: 10,
    pro: 100,
  },

  /**
   * Specific endpoint rate limit configurations
   * These override the global defaults for sensitive operations
   */
  uploads: {
    burst: 10, // Maximum uploads in burst window
    window: 60_000, // 1 minute window
    daily: 1000, // Maximum uploads per day
  },

  analytics: {
    base: 100, // Base requests per minute
    window: 60_000, // 1 minute window
  },

  cdn: {
    variantMiss: 1000, // Maximum variant generation requests per IP
    window: 60_000, // 1 minute window
  },

  customTransform: {
    limit: 10, // Maximum new custom variants per window
    window: 60_000, // 1 minute window
    maxVariantsPerImage: 100, // Maximum cached variants per image
  },

  publicEndpoint: {
    limit: 60, // Public endpoint requests per IP
    window: 60_000, // 1 minute window
  },

  webhookTest: {
    limit: 5, // Maximum test webhook deliveries per window
    window: 60_000, // 1 minute window
  },

  /**
   * Cache and TTL settings
   */
  cache: {
    planTierTtl: 300, // 5 minutes cache for plan tier lookups
    minBucketTtl: 60, // Minimum TTL for rate limit buckets (seconds)
  },
} as const;

// Backward compatibility exports - maintain existing constant names
export const RATE_LIMIT_UPLOAD_BURST = RATE_LIMITS.uploads.burst;
export const RATE_LIMIT_UPLOAD_WINDOW_MS = RATE_LIMITS.uploads.window;
export const RATE_LIMIT_UPLOAD_DAILY = RATE_LIMITS.uploads.daily;
export const RATE_LIMIT_CDN_VARIANT_MISS = RATE_LIMITS.cdn.variantMiss;
export const RATE_LIMIT_PUBLIC_ENDPOINT = RATE_LIMITS.publicEndpoint.limit;
export const RATE_LIMIT_PUBLIC_ENDPOINT_WINDOW_MS = RATE_LIMITS.publicEndpoint.window;
export const RATE_LIMIT_MIN_TTL_SECONDS = RATE_LIMITS.cache.minBucketTtl;
export const RATE_LIMIT_MULTIPLIER_FREE = RATE_LIMITS.planMultipliers.free;
export const RATE_LIMIT_MULTIPLIER_STARTER = RATE_LIMITS.planMultipliers.starter;
export const RATE_LIMIT_MULTIPLIER_PRO = RATE_LIMITS.planMultipliers.pro;
export const RATE_LIMIT_PLAN_CACHE_TTL_SECONDS = RATE_LIMITS.cache.planTierTtl;

// Additional exports for CDN and custom transforms (from security.ts and custom-transform-params.ts)
export const RATE_LIMIT_WINDOW_MS = RATE_LIMITS.cdn.window;
export const RATE_LIMIT_CDN_MAX = RATE_LIMITS.cdn.variantMiss;
export const CUSTOM_TRANSFORM_RATE_LIMIT = RATE_LIMITS.customTransform.limit;
export const CUSTOM_TRANSFORM_RATE_LIMIT_WINDOW_MS = RATE_LIMITS.customTransform.window;
export const MAX_CUSTOM_VARIANTS_PER_IMAGE = RATE_LIMITS.customTransform.maxVariantsPerImage;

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
 * CDN serving configuration
 */

// Auto-complete lock TTL in seconds (prevents duplicate auto-complete operations)
export const AUTO_COMPLETE_LOCK_TTL_SEC = 120;

// Delay in milliseconds when waiting for lock acquisition to complete
export const AUTO_COMPLETE_RETRY_DELAY_MS = 250;

// Number of retries for metadata refresh after auto-complete
export const METADATA_REFRESH_RETRY_COUNT = 3;

// Delay in milliseconds between metadata refresh retries
export const METADATA_REFRESH_RETRY_DELAY_MS = 50;

// Throttle TTL in seconds for last_accessed_at updates (prevents excessive DB writes)
export const LAST_ACCESSED_THROTTLE_TTL_SEC = 3600;

/**
 * Logging configuration
 */

// Length of request ID shown in logs
export const LOG_REQUEST_ID_LENGTH = 8;

// Threshold for slow request warning in milliseconds
export const SLOW_REQUEST_THRESHOLD_MS = 1000;
