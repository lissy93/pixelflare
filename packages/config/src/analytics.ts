/**
 * Analytics Configuration
 * For configuring CDN usage stats
 * Which enables users can see analytics about their image usage
 */

// Max number of days user can query at once
export const ANALYTICS_MAX_DAYS = 90;

// And default num days to show
export const ANALYTICS_DEFAULT_DAYS = 30;

// Enable real-time D1 writes for immediate dashboard availability
export const ANALYTICS_REALTIME_ENABLED_DEFAULT = true;

// Enable batch aggregation from Analytics Engine to D1
export const ANALYTICS_BATCH_ENABLED_DEFAULT = true;

// Cron schedule for analytics aggregation
export const ANALYTICS_AGGREGATION_CRON_DEFAULT = '0 2 * * *';

// Number of days worth of data to aggregate per batch job
export const ANALYTICS_AGGREGATION_DAYS_DEFAULT = 1;

// The  Analytics Engine dataset name (in cloudflare)
export const ANALYTICS_DATASET_DEFAULT = 'pixflare_cdn_metrics';

// For backward compatibility
export const ANALYTICS_DATASET = ANALYTICS_DATASET_DEFAULT;

// How long to retain analytics data in D1
export const ANALYTICS_RETENTION_DAYS_DEFAULT = 90;

// Most days the nightly job rolls up per run, so a backlog clears gently over a few nights
export const ANALYTICS_DIMENSION_ROLLUP_MAX_DAYS = 7;

// Country code for unknown/unspecified countries
export const ANALYTICS_UNKNOWN_COUNTRY = 'XX';

// Referrer tracking configuration
export const ANALYTICS_REFERRER_MAX_LENGTH = 2048; // Maximum length of referrer URL to store
export const ANALYTICS_TRACK_DIRECT_REFERRER = true; // Track requests with no referrer as 'Direct'
export const ANALYTICS_DEFAULT_REFERRER_LIMIT = 20; // Default number of top referrers to return
export const ANALYTICS_TOP_REFERRERS_LIMIT = 50; // Referrer URLs in usage stats, extra for grouping
