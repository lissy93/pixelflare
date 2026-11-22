/**
 * Scheduled Jobs Configuration
 *
 * Constants and helpers for cron jobs and scheduled tasks
 * Runtime values are read from Env bindings in worker code
 */

/**
 * Default cron schedules
 */

/** Default cron schedule for cleanup job (daily at 1 AM UTC) */
export const CLEANUP_CRON_DEFAULT = '0 1 * * *';

/** Default cron schedule for the analytics import and rollups (every 15 minutes) */
export const ANALYTICS_CRON_DEFAULT = '*/15 * * * *';

/** Default cron schedule for S3 backup sync (daily at 3 AM UTC) */
export const BACKUP_SYNC_CRON_DEFAULT = '0 3 * * *';

/**
 * Default feature flags
 */

/** Default: enable cleanup job */
export const CLEANUP_ENABLED_DEFAULT = true;

/** Default: enable analytics aggregation job */
export const ANALYTICS_AGGREGATION_ENABLED_DEFAULT = true;

/** Default: enable backup sync job */
export const BACKUP_SYNC_ENABLED_DEFAULT = true;

/**
 * Default retention periods
 */

/** Default soft delete retention period in days */
export const SOFT_DELETE_RETENTION_DAYS_DEFAULT = 30;

/** Convert days to milliseconds */
export const SOFT_DELETE_RETENTION_MS_DEFAULT =
  SOFT_DELETE_RETENTION_DAYS_DEFAULT * 24 * 60 * 60 * 1000;

/**
 * Runtime configuration helpers
 * These functions accept runtime config values from Env
 */

export interface CronConfig {
  cleanupCron: string;
  analyticsCron: string;
  backupCron: string;
  cleanupEnabled: boolean;
  analyticsEnabled: boolean;
  backupEnabled: boolean;
}

/**
 * Get all configured cron schedules
 * Used to generate wrangler.toml cron configuration
 */
export function getAllCronSchedules(config: CronConfig): string[] {
  const schedules: string[] = [];

  if (config.cleanupEnabled) {
    schedules.push(config.cleanupCron);
  }

  if (config.analyticsEnabled) {
    schedules.push(config.analyticsCron);
  }

  if (config.backupEnabled) {
    schedules.push(config.backupCron);
  }

  return schedules;
}

/**
 * Get cron job handler for a specific schedule
 * Maps a cron schedule string to a job type
 */
export function getCronJobType(
  cronSchedule: string,
  config: CronConfig
): 'cleanup' | 'analytics' | 'backup' | null {
  if (cronSchedule === config.cleanupCron && config.cleanupEnabled) {
    return 'cleanup';
  }

  if (cronSchedule === config.analyticsCron && config.analyticsEnabled) {
    return 'analytics';
  }

  if (cronSchedule === config.backupCron && config.backupEnabled) {
    return 'backup';
  }

  return null;
}

/**
 * Parse soft delete retention from env (days to milliseconds)
 */
export function parseSoftDeleteRetentionMs(days?: string): number {
  const parsedDays = days ? parseInt(days, 10) : SOFT_DELETE_RETENTION_DAYS_DEFAULT;
  return parsedDays * 24 * 60 * 60 * 1000;
}
