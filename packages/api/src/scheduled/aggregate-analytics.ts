/**
 * Scheduled Analytics Job
 *
 * Imports traffic from Analytics Engine, rolls up the dashboard breakdowns, snapshots storage once
 * a day and trims old analytics. Fine to run often, and every 15 minutes keeps today's stats live.
 */

import { ANALYTICS_RETENTION_DAYS_DEFAULT } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import {
  addDaysToDate,
  getAnalyticsImportCredentials,
  isAnalyticsEnabled,
  isRealtimeAnalyticsEnabled,
} from '@/lib/analytics';
import { logger } from '@/lib/logger';
import {
  cleanupOldAnalytics,
  importLiveTraffic,
  importNextFinishedDay,
  rollupAnalyticsDays,
  rollupSettledMonth,
  snapshotStorageToD1,
} from '@/services/analytics';
import { getMarkers, setMarker } from '@/services/analytics/markers';

const HOUSEKEEPING_DATE_KEY = 'housekeeping_date';

/* Run one part of the job, logging a failure without stopping the rest */
async function runStep<T>(name: string, step: () => Promise<T>): Promise<T | undefined> {
  try {
    return await step();
  } catch (error) {
    logger.error(`${name} failed`, error);
    return undefined;
  }
}

/* Retention from config, falling back to the default if it's missing or nonsense */
function retentionDays(env: Env): number {
  if (!env.ANALYTICS_RETENTION_DAYS) return ANALYTICS_RETENTION_DAYS_DEFAULT;
  const days = parseInt(env.ANALYTICS_RETENTION_DAYS, 10);
  if (isNaN(days) || days < 0) {
    logger.warn('Invalid ANALYTICS_RETENTION_DAYS, using default', {
      configuredValue: env.ANALYTICS_RETENTION_DAYS,
      usingDefault: ANALYTICS_RETENTION_DAYS_DEFAULT,
    });
    return ANALYTICS_RETENTION_DAYS_DEFAULT;
  }
  return days;
}

/* Once a day, yesterday's storage snapshot */
async function runDailyHousekeeping(env: Env, today: string): Promise<boolean> {
  const lastRun = (await getMarkers(env.DB, [HOUSEKEEPING_DATE_KEY])).get(HOUSEKEEPING_DATE_KEY);
  if (lastRun && lastRun >= today) return false;

  if (!isRealtimeAnalyticsEnabled(env) && !getAnalyticsImportCredentials(env)) {
    logger.warn(
      'Analytics has no way into D1, turn on realtime or add Analytics Engine credentials'
    );
  }

  // A missed snapshot is lost for good, so it gets retried on the next run
  const yesterday = addDaysToDate(today, -1);
  const snapshotted = await runStep('Storage snapshot', () =>
    snapshotStorageToD1(env.DB, yesterday)
  );
  if (snapshotted === undefined) return false;

  await setMarker(env.DB, HOUSEKEEPING_DATE_KEY, today, 'MAX').run();
  return true;
}

/**
 * Scheduled handler for the analytics job
 */
export async function handleScheduledAggregation(env: Env, now = new Date()) {
  if (!isAnalyticsEnabled(env)) {
    logger.info('Analytics disabled, skipping the analytics job');
    return {};
  }

  const today = now.toISOString().slice(0, 10);
  const yesterday = addDaysToDate(today, -1);
  const credentials = getAnalyticsImportCredentials(env);

  const importedDay = credentials
    ? await runStep('Analytics day import', () => importNextFinishedDay(credentials, env.DB, now))
    : null;
  const liveRows = credentials
    ? await runStep('Live analytics import', () => importLiveTraffic(env, credentials, env.DB, now))
    : undefined;
  const rolledUpDays = await runStep('Analytics rollup', () =>
    rollupAnalyticsDays(env.DB, yesterday)
  );
  const housekeeping = await runStep('Analytics housekeeping', () =>
    runDailyHousekeeping(env, today)
  );
  // Both are a quick no-op most runs, and doing a little each run keeps any backlog gentle
  const rolledUpMonth = await runStep('Monthly analytics rollup', () =>
    rollupSettledMonth(env.DB, now)
  );
  const removedRows = await runStep('Analytics cleanup', () =>
    cleanupOldAnalytics(env.DB, retentionDays(env), today)
  );

  return {
    importedDay,
    liveRows,
    rolledUpDays: rolledUpDays?.length,
    housekeeping,
    rolledUpMonth,
    removedRows,
  };
}
