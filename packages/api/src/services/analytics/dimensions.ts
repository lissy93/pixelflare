/**
 * Analytics Service - Daily Dimension Rollups
 *
 * Nightly per-day totals for each variant, format, country and referrer, so breakdowns stay
 * cheap at scale. Days outside the rolled up run (today, or not backfilled yet) read raw rows.
 */

import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import { ANALYTICS_DIMENSION_ROLLUP_MAX_DAYS } from '@pixflare/config';
import { addDaysToDate } from '@/lib/analytics';
import { logger } from '@/lib/logger';
import { ALWAYS, getMarkers, setMarker, type SqlCondition } from './markers';

export type AnalyticsDimension = 'variant' | 'format' | 'country' | 'referrer';

export const ANALYTICS_DIMENSIONS: readonly AnalyticsDimension[] = [
  'variant',
  'format',
  'country',
  'referrer',
];

/* The unbroken run of days held in analytics_daily_dimensions, both ends included */
export interface RolledUpDays {
  from: string;
  through: string;
}

/* Date range to read, and which days the rollup table can answer for */
export interface DimensionRange {
  startDate: string;
  endDate: string;
  rolledUp: RolledUpDays | null;
}

export interface DimensionDayRow {
  date: string;
  value: string;
  requests: number;
  bandwidth_bytes: number;
}

export type DimensionTotalRow = Omit<DimensionDayRow, 'date'>;

const ROLLED_UP_FROM_KEY = 'dimensions_rolled_up_from';
const ROLLED_UP_THROUGH_KEY = 'dimensions_rolled_up_through';

// Every writer pairs an owner's image rows with a totals row, so these list a day's owners
const USER_TOTALS_FILTER =
  "image_id = '' AND variant = '' AND requested_format = '' AND country = '' AND referrer = ''";

const earlier = (a: string, b: string) => (a < b ? a : b);
const later = (a: string, b: string) => (a > b ? a : b);

/* How a dimension's value comes out of an analytics_daily row, for rollups and raw reads */
function dimensionSql(dimension: AnalyticsDimension): { value: string; filter: string } {
  switch (dimension) {
    case 'variant':
      return {
        value: "CASE WHEN variant IN ('', 'original') THEN 'original' ELSE variant END",
        filter: '',
      };
    case 'format':
      return {
        value: "CASE WHEN requested_format = '' THEN 'original' ELSE requested_format END",
        filter: '',
      };
    case 'country':
      return { value: 'country', filter: "AND country != ''" };
    case 'referrer':
      return { value: 'referrer', filter: "AND referrer != ''" };
  }
}

/* Get the run of rolled up days, or null before the first nightly rollup */
export async function getRolledUpDays(rawDb: D1Database): Promise<RolledUpDays | null> {
  const markers = await getMarkers(rawDb, [ROLLED_UP_FROM_KEY, ROLLED_UP_THROUGH_KEY]);
  const from = markers.get(ROLLED_UP_FROM_KEY);
  const through = markers.get(ROLLED_UP_THROUGH_KEY);
  return from && through ? { from, through } : null;
}

/* Rolled up days from the dimensions table, and any others in range summed from raw rows */
function dimensionRowsQuery(
  owner: string,
  dimension: AnalyticsDimension,
  { startDate, endDate, rolledUp }: DimensionRange
): { sql: string; params: string[] } {
  const { value, filter } = dimensionSql(dimension);
  const parts: string[] = [];
  const params: string[] = [];

  // Each part is a tight (owner, date) range, so raw reads only touch the days they need
  const addRaw = (from: string, to: string) => {
    if (from > to) return;
    parts.push(`SELECT date, ${value} AS value, requests, bandwidth_bytes
      FROM analytics_daily
      WHERE owner = ? AND date >= ? AND date <= ? AND image_id != '' ${filter}`);
    params.push(owner, from, to);
  };
  const addRolledUp = (from: string, to: string) => {
    if (from > to) return;
    parts.push(`SELECT date, value, requests, bandwidth_bytes
      FROM analytics_daily_dimensions
      WHERE owner = ? AND dimension = ? AND date >= ? AND date <= ?`);
    params.push(owner, dimension, from, to);
  };

  if (rolledUp) {
    addRaw(startDate, earlier(endDate, addDaysToDate(rolledUp.from, -1)));
    addRolledUp(later(startDate, rolledUp.from), earlier(endDate, rolledUp.through));
    addRaw(later(startDate, addDaysToDate(rolledUp.through, 1)), endDate);
  } else {
    addRaw(startDate, endDate);
  }

  return { sql: parts.join('\nUNION ALL\n'), params };
}

/* Requests and bandwidth for each value of a dimension on each day, oldest first */
export async function getDimensionByDay(
  rawDb: D1Database,
  owner: string,
  dimension: AnalyticsDimension,
  range: DimensionRange
): Promise<DimensionDayRow[]> {
  const { sql, params } = dimensionRowsQuery(owner, dimension, range);
  const result = await rawDb
    .prepare(
      `SELECT date, value, SUM(requests) AS requests, SUM(bandwidth_bytes) AS bandwidth_bytes
       FROM (${sql})
       GROUP BY date, value
       ORDER BY date ASC, value ASC`
    )
    .bind(...params)
    .all<DimensionDayRow>();
  return result.results;
}

/* Requests and bandwidth for each value of a dimension over the whole range, busiest first */
export async function getDimensionTotals(
  rawDb: D1Database,
  owner: string,
  dimension: AnalyticsDimension,
  range: DimensionRange,
  limit?: number
): Promise<DimensionTotalRow[]> {
  const { sql, params } = dimensionRowsQuery(owner, dimension, range);
  const result = await rawDb
    .prepare(
      `SELECT value, SUM(requests) AS requests, SUM(bandwidth_bytes) AS bandwidth_bytes
       FROM (${sql})
       GROUP BY value
       ORDER BY requests DESC
       LIMIT ?`
    )
    .bind(...params, limit ?? -1)
    .all<DimensionTotalRow>();
  return result.results;
}

/* Clear then refill one day's rollup for every owner, if the condition holds when it runs */
function replaceDayStatements(
  rawDb: D1Database,
  date: string,
  onlyIf: SqlCondition
): D1PreparedStatement[] {
  // Going through each owner's totals row lets SQLite use the (owner, date) index, not a scan
  const inserts = ANALYTICS_DIMENSIONS.map((dimension) => {
    const { value, filter } = dimensionSql(dimension);
    return rawDb
      .prepare(
        `INSERT INTO analytics_daily_dimensions
           (owner, dimension, date, value, requests, bandwidth_bytes)
         SELECT owner, ?, date, ${value}, SUM(requests), SUM(bandwidth_bytes)
         FROM analytics_daily
         WHERE date = ? AND image_id != '' ${filter} AND ${onlyIf.sql}
           AND owner IN (SELECT owner FROM analytics_daily WHERE date = ? AND ${USER_TOTALS_FILTER})
         GROUP BY owner, 4`
      )
      .bind(dimension, date, ...onlyIf.params, date);
  });

  return [
    rawDb
      .prepare(`DELETE FROM analytics_daily_dimensions WHERE date = ? AND ${onlyIf.sql}`)
      .bind(date, ...onlyIf.params),
    ...inserts,
  ];
}

/* Roll up one day and widen the run to take it in, never shrinking it */
function rollupDayStatements(rawDb: D1Database, date: string): D1PreparedStatement[] {
  return [
    ...replaceDayStatements(rawDb, date, ALWAYS),
    setMarker(rawDb, ROLLED_UP_FROM_KEY, date, 'MIN'),
    setMarker(rawDb, ROLLED_UP_THROUGH_KEY, date, 'MAX'),
  ];
}

/* Refresh a day's rollup inside a writer's batch, only if the day's in the run when it runs */
export function refreshRollupStatements(rawDb: D1Database, date: string): D1PreparedStatement[] {
  // Checked at run time, so a rollup landing between planning and writing still gets refreshed
  const inRun = {
    sql: `? BETWEEN (SELECT value FROM analytics_meta WHERE key = ?)
      AND (SELECT value FROM analytics_meta WHERE key = ?)`,
    params: [date, ROLLED_UP_FROM_KEY, ROLLED_UP_THROUGH_KEY],
  };
  return replaceDayStatements(rawDb, date, inRun);
}

/* Oldest day with any analytics, which is as far back as the backfill needs to go */
async function getOldestAnalyticsDate(rawDb: D1Database): Promise<string | null> {
  const row = await rawDb
    .prepare(`SELECT MIN(date) AS date FROM analytics_daily WHERE ${USER_TOTALS_FILTER}`)
    .first<{ date: string | null }>();
  return row?.date ?? null;
}

/* Days to roll up this run, newest first in priority, so recent stats speed up soonest */
function planRollup(
  rolledUp: RolledUpDays | null,
  throughDate: string,
  oldestDate: string | null
): string[] {
  const dates: string[] = [];
  const hasRoom = () => dates.length < ANALYTICS_DIMENSION_ROLLUP_MAX_DAYS;

  // Days since the last run
  let date = rolledUp ? addDaysToDate(rolledUp.through, 1) : throughDate;
  for (; date <= throughDate && hasRoom(); date = addDaysToDate(date, 1)) {
    dates.push(date);
  }

  // Then backfill older days, working back until every day with analytics is in
  date = addDaysToDate(rolledUp?.from ?? throughDate, -1);
  for (; oldestDate && date >= oldestDate && hasRoom(); date = addDaysToDate(date, -1)) {
    dates.push(date);
  }

  return dates;
}

/* Roll finished days into the dimensions table, one transaction each so a failure resumes */
export async function rollupDailyDimensions(
  rawDb: D1Database,
  throughDate: string
): Promise<string[]> {
  const [rolledUp, oldestDate] = await Promise.all([
    getRolledUpDays(rawDb),
    getOldestAnalyticsDate(rawDb),
  ]);
  const dates = planRollup(rolledUp, throughDate, oldestDate);
  if (dates.length === 0) return dates;

  for (const date of dates) {
    const results = await rawDb.batch(rollupDayStatements(rawDb, date));
    const rows = Object.fromEntries(
      ANALYTICS_DIMENSIONS.map((dimension, i) => [dimension, results[i + 1]?.meta.changes ?? 0])
    );
    logger.info('Rolled up analytics dimensions', { date, rows });
  }

  const progress = { ...(await getRolledUpDays(rawDb)), throughDate, oldestDate };
  if (!progress.through || progress.through < throughDate) {
    logger.warn('Analytics dimension rollup is behind, will catch up on the next run', progress);
  } else {
    logger.info('Analytics dimension rollup finished', progress);
  }

  return dates;
}
