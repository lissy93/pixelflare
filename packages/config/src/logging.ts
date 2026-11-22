/**
 * Logging Configuration
 * Configuration for structured logging and observability
 */

/**
 * Very slow request threshold in milliseconds
 * Requests exceeding this duration will be logged as errors
 */
export const VERY_SLOW_REQUEST_THRESHOLD_MS = 5000;

/**
 * How many levels of error.cause to follow when logging or classifying an error
 * Drizzle wraps D1 errors, so the real reason is usually one level down
 */
export const ERROR_CAUSE_MAX_DEPTH = 5;

/**
 * Log sampling rates for different environments
 */
export const LOG_SAMPLING_RATES = {
  development: 1.0, // 100% - log everything in dev
  production: 0.1, // 10% - sample 10% of requests in production
  testing: 0, // 0% - no logging during tests
} as const;

/**
 * Log retention periods (in days)
 */
export const LOG_RETENTION_DAYS = {
  cloudflare_dashboard: 30, // Cloudflare Workers Logs retention
  r2_archive: 365, // Long-term storage in R2
} as const;

/**
 * Logpush configuration
 */
export const LOGPUSH_CONFIG = {
  // R2 bucket path structure for logs
  pathPrefix: 'logs/workers',
  pathDateFormat: 'YYYY/MM/DD', // Organize by year/month/day

  // Log filtering
  minLogLevel: 'info' as const,
  includeAllErrors: true, // Always include errors regardless of sampling

  // Batch settings
  maxBatchSizeBytes: 5_000_000, // 5MB batches
  maxBatchIntervalSeconds: 30, // Push every 30 seconds
} as const;

/**
 * Fields to include in structured logs
 */
export const STRUCTURED_LOG_FIELDS = [
  'timestamp',
  'level',
  'message',
  'requestId',
  'userId',
  'path',
  'method',
  'statusCode',
  'duration',
  'errorName',
  'errorMessage',
  'errorStack',
] as const;

/**
 * Sensitive fields that should never be logged
 */
export const SENSITIVE_LOG_FIELDS = [
  'password',
  'token',
  'secret',
  'apiKey',
  'privateKey',
  'authorization',
  'cookie',
  'sessionId',
] as const;
