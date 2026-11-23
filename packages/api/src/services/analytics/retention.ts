/**
 * Analytics Service - Retention
 *
 * Rolls each finished month into analytics_monthly, then removes daily rows once they're past the
 * retention window. Both go a little at a time, so a backlog never turns into one huge write.
 */

import type { D1Database } from '@cloudflare/workers-types';
import { ANALYTICS_CLEANUP_CHUNK_ROWS, ANALYTICS_CLEANUP_MAX_CHUNKS } from '@pixflare/config';
import { addDaysToDate } from '@/lib/analytics';
import { logger } from '@/lib/logger';
import { getOldestOpenDate } from './aggregation';
import { getMarkers, setMarker } from './markers';
import { getOldestAnalyticsDate, USER_TOTALS_FILTER } from './rollups';

// Newest month rolled up from the daily rows, and the newest month cleanup can take days from
const MONTHLY_ROLLED_UP_THROUGH_KEY = 'monthly_rolled_up_through';
// Newest month cleanup has started on, so its daily rows can no longer be trusted as complete
const DAILY_TRIMMED_THROUGH_KEY = 'daily_trimmed_through';

// The rollup tables have their own date index, so a chunk of them goes by date range
const ROLLUP_CHUNK_DELETES = [
  `DELETE FROM analytics_daily_dimensions WHERE (owner, dimension, date, value) IN (
     SELECT owner, dimension, date, value FROM analytics_daily_dimensions WHERE date < ?1 LIMIT ?2
   )`,
  `DELETE FROM analytics_daily_images WHERE (owner, date, image_id, variant) IN (
     SELECT owner, date, image_id, variant FROM analytics_daily_images WHERE date < ?1 LIMIT ?2
   )`,
];

// A chunk of one day's rows, looked up by owner, totals last since they're how the day is found
const DAY_CHUNK_DELETES = [
  `DELETE FROM analytics_daily WHERE rowid IN (
     SELECT rowid FROM analytics_daily
     WHERE date = ?1 AND NOT (${USER_TOTALS_FILTER}) AND owner IN (
       SELECT owner FROM analytics_daily WHERE date = ?1 AND ${USER_TOTALS_FILTER}
     )
     LIMIT ?2
   )`,
  `DELETE FROM analytics_daily WHERE rowid IN (
     SELECT rowid FROM analytics_daily WHERE date = ?1 AND ${USER_TOTALS_FILTER} LIMIT ?2
   )`,
];

const monthOf = (date: string) => date.slice(0, 7);

function nextMonth(month: string): string {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  return monthOf(date.toISOString());
}

async function getMarker(rawDb: D1Database, key: string): Promise<string | undefined> {
  return (await getMarkers(rawDb, [key])).get(key);
}

/* Newest month that's lost some daily rows, so only its monthly total is whole */
export function getDailyTrimmedThrough(rawDb: D1Database): Promise<string | undefined> {
  return getMarker(rawDb, DAILY_TRIMMED_THROUGH_KEY);
}

/* Roll the oldest finished month not yet in analytics_monthly into it, one month per run */
export async function rollupSettledMonth(rawDb: D1Database, today: string): Promise<string | null> {
  // A month only settles once the import can no longer add to any of its days
  const firstUnsettled = monthOf(await getOldestOpenDate(rawDb, today));
  const rolledUpThrough = await getMarker(rawDb, MONTHLY_ROLLED_UP_THROUGH_KEY);
  const month = rolledUpThrough
    ? nextMonth(rolledUpThrough)
    : await getOldestAnalyticsDate(rawDb).then((date) => date && monthOf(date));
  if (!month || month >= firstUnsettled) return null;

  // A month that's already there came from the old import, and may have lost days since
  const [inserted] = await rawDb.batch([
    rawDb
      .prepare(
        `INSERT INTO analytics_monthly (owner, year_month, requests, bandwidth_bytes)
         SELECT owner, ?, SUM(requests), SUM(bandwidth_bytes)
         FROM analytics_daily
         WHERE date >= ? AND date < ? AND ${USER_TOTALS_FILTER}
         GROUP BY owner
         ON CONFLICT (owner, year_month) DO NOTHING`
      )
      .bind(month, `${month}-01`, `${nextMonth(month)}-01`),
    setMarker(rawDb, MONTHLY_ROLLED_UP_THROUGH_KEY, month, 'MAX'),
  ]);
  logger.info('Rolled up analytics month', { month, owners: inserted?.meta.changes ?? 0 });
  return month;
}

/* Remove daily rows from before the retention window, oldest day first, in small chunks */
export async function cleanupOldAnalytics(
  rawDb: D1Database,
  retentionDays: number,
  today: string
): Promise<number> {
  const rolledUpThrough = await getMarker(rawDb, MONTHLY_ROLLED_UP_THROUGH_KEY);
  if (!rolledUpThrough) return 0;

  // Only whole months already in analytics_monthly, so a month is never left half in each
  const retentionStart = `${monthOf(addDaysToDate(today, -retentionDays))}-01`;
  const rolledUpBefore = `${nextMonth(rolledUpThrough)}-01`;
  const before = retentionStart < rolledUpBefore ? retentionStart : rolledUpBefore;

  let chunks = 0;
  let rows = 0;
  // Deletes chunks until one comes back short, which means there's nothing left to delete
  const clear = async (sql: string, value: string): Promise<boolean> => {
    let changes = ANALYTICS_CLEANUP_CHUNK_ROWS;
    while (changes === ANALYTICS_CLEANUP_CHUNK_ROWS && chunks < ANALYTICS_CLEANUP_MAX_CHUNKS) {
      ({ changes } = (
        await rawDb.prepare(sql).bind(value, ANALYTICS_CLEANUP_CHUNK_ROWS).run()
      ).meta);
      chunks++;
      rows += changes;
    }
    return changes < ANALYTICS_CLEANUP_CHUNK_ROWS;
  };

  for (const sql of ROLLUP_CHUNK_DELETES) await clear(sql, before);

  let trimming: string | undefined;
  while (chunks < ANALYTICS_CLEANUP_MAX_CHUNKS) {
    const date = await getOldestAnalyticsDate(rawDb);
    if (!date || date >= before) break;
    if (monthOf(date) !== trimming) {
      trimming = monthOf(date);
      await setMarker(rawDb, DAILY_TRIMMED_THROUGH_KEY, trimming, 'MAX').run();
    }
    for (const sql of DAY_CHUNK_DELETES) {
      if (!(await clear(sql, date))) break;
    }
  }

  if (rows > 0) {
    logger.info('Removed old analytics', {
      before,
      rows,
      hitChunkLimit: chunks === ANALYTICS_CLEANUP_MAX_CHUNKS,
    });
  }
  return rows;
}
