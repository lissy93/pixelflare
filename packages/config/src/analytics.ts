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

// Number of days worth of data to aggregate per batch job
export const ANALYTICS_AGGREGATION_DAYS_DEFAULT = 1;

// The  Analytics Engine dataset name (in cloudflare)
export const ANALYTICS_DATASET_DEFAULT = 'pixflare_cdn_metrics';

// For backward compatibility
export const ANALYTICS_DATASET = ANALYTICS_DATASET_DEFAULT;

// How long D1 keeps daily analytics, a bit over a year so the requests heatmap stays daily
export const ANALYTICS_RETENTION_DAYS_DEFAULT = 400;

// How long Analytics Engine gets to settle before a stretch of traffic is imported into D1
export const ANALYTICS_IMPORT_LAG_MINUTES = 10;

// Longest stretch of traffic one run imports, so catching up after a gap goes in steps
export const ANALYTICS_IMPORT_MAX_WINDOW_MINUTES = 60;

// Rows one run aims to stay under, as each is indexed several times and D1 turns away heavy writes
export const ANALYTICS_IMPORT_MAX_ROWS = 2000;

// Rows per Analytics Engine SQL page
export const ANALYTICS_IMPORT_PAGE_SIZE = 10000;

// Rows per D1 insert, which stays under D1's 2MB value limit even with long referrer URLs
export const ANALYTICS_IMPORT_WRITE_CHUNK = 500;

// Most days one run rolls up, as each takes D1 about a second and it turns away heavy bursts
export const ANALYTICS_DIMENSION_ROLLUP_MAX_DAYS = 2;

// Rows per cleanup delete, as each daily row has several indexes and D1 turns away heavy writes
export const ANALYTICS_CLEANUP_CHUNK_ROWS = 1000;

// Most cleanup deletes per run, so a backlog clears over many runs rather than in one burst
export const ANALYTICS_CLEANUP_MAX_CHUNKS = 6;

// Country code for unknown/unspecified countries
export const ANALYTICS_UNKNOWN_COUNTRY = 'XX';

// Referrer tracking configuration
export const ANALYTICS_REFERRER_MAX_LENGTH = 2048; // Maximum length of referrer URL to store
export const ANALYTICS_TRACK_DIRECT_REFERRER = true; // Track requests with no referrer as 'Direct'
export const ANALYTICS_DEFAULT_REFERRER_LIMIT = 20; // Default number of top referrers to return
export const ANALYTICS_TOP_REFERRERS_LIMIT = 50; // Referrer URLs in usage stats, extra for grouping
