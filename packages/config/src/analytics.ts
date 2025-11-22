/**
 * Analytics Configuration
 *
 * Configuration constants for analytics collection, aggregation, and retention
 * Runtime values are read from Env bindings in worker code
 */

/**
 * Query limits for analytics API endpoints
 */

/** Maximum days user can query in analytics API */
export const ANALYTICS_MAX_DAYS = 90;

/** Default query period for analytics API (days) */
export const ANALYTICS_DEFAULT_DAYS = 30;

/**
 * Default values for analytics configuration
 * These are used as fallbacks when environment variables are not set
 */

/** Default: enable real-time D1 writes for immediate dashboard availability */
export const ANALYTICS_REALTIME_ENABLED_DEFAULT = true;

/** Default: enable batch aggregation from Analytics Engine to D1 */
export const ANALYTICS_BATCH_ENABLED_DEFAULT = true;

/** Default cron schedule for analytics aggregation (2am daily UTC) */
export const ANALYTICS_AGGREGATION_CRON_DEFAULT = '0 2 * * *';

/** Default: aggregate 1 day of data per batch job */
export const ANALYTICS_AGGREGATION_DAYS_DEFAULT = 1;

/** Default Analytics Engine dataset name */
export const ANALYTICS_DATASET_DEFAULT = 'pixflare_cdn_metrics';

// For backward compatibility
export const ANALYTICS_DATASET = ANALYTICS_DATASET_DEFAULT;

/** Default days to retain analytics data in D1 */
export const ANALYTICS_RETENTION_DAYS_DEFAULT = 90;

/**
 * Constants
 */

/** Unknown country code for requests without geo data */
export const ANALYTICS_UNKNOWN_COUNTRY = 'XX';
