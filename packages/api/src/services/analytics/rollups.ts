/**
 * Analytics Service - Daily Rollups
 *
 * Per-day totals for each variant, format, country and referrer, and for each image, so
 * breakdowns, flows and request sorting stay cheap at scale. Days outside the rolled up run
 * (today, or not backfilled yet) are read from raw rows instead.
 */

import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import { ANALYTICS_DIMENSION_ROLLUP_MAX_DAYS } from '@pixflare/config';
import { addDaysToDate } from '@/lib/analytics';
import { logger } from '@/lib/logger';
import { ALWAYS, getMarkers, setMarker, type SqlFragment } from './markers';

export type AnalyticsDimension = 'variant' | 'format' | 'country' | 'referrer';

export const ANALYTICS_DIMENSIONS: readonly AnalyticsDimension[] = [
  'variant',
  'format',
  'country',
  'referrer',
];

/* The unbroken run of days held in the rollup tables, both ends included */
export interface RolledUpDays {
  from: string;
  through: string;
}

/* Date range to read, and which days the rollup tables can answer for */
export interface AnalyticsRange {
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

type DateSpan = [from: string, to: string];

const ROLLED_UP_FROM_KEY = 'dimensions_rolled_up_from';
const ROLLED_UP_THROUGH_KEY = 'dimensions_rolled_up_through';

// Every writer pairs an owner's image rows with a totals row, so these list a day's owners
export const USER_TOTALS_FILTER =
  "image_id = '' AND variant = '' AND requested_format = '' AND country = '' AND referrer = ''";
const DAYS_OWNERS = `SELECT owner FROM analytics_daily WHERE date = ? AND ${USER_TOTALS_FILTER}`;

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

/* Get the run of rolled up days, or null before the first rollup */
export async function getRolledUpDays(rawDb: D1Database): Promise<RolledUpDays | null> {
  const markers = await getMarkers(rawDb, [ROLLED_UP_FROM_KEY, ROLLED_UP_THROUGH_KEY]);
  const from = markers.get(ROLLED_UP_FROM_KEY);
  const through = markers.get(ROLLED_UP_THROUGH_KEY);
  return from && through ? { from, through } : null;
}

/* A rollup table for the days it covers and raw rows either side, as one subquery */
function unionQuery(
  { startDate, endDate, rolledUp }: AnalyticsRange,
  rolledUpPart: (span: DateSpan) => SqlFragment,
  rawPart: (span: DateSpan) => SqlFragment
): SqlFragment {
  // Each part is a tight (owner, date) range, so raw reads only touch the days they need
  const parts = rolledUp
    ? [
        rawPart([startDate, earlier(endDate, addDaysToDate(rolledUp.from, -1))]),
        rolledUpPart([later(startDate, rolledUp.from), earlier(endDate, rolledUp.through)]),
        rawPart([later(startDate, addDaysToDate(rolledUp.through, 1)), endDate]),
      ]
    : [rawPart([startDate, endDate])];

  // Parts for empty spans still run but match nothing, keeping the SQL shape the same
  return {
    sql: parts.map((part) => part.sql).join('\nUNION ALL\n'),
    params: parts.flatMap((part) => part.params),
  };
}

/* Each day's requests and bandwidth for one dimension, as rows of date and value */
function dimensionRowsQuery(
  owner: string,
  dimension: AnalyticsDimension,
  range: AnalyticsRange
): SqlFragment {
  const { value, filter } = dimensionSql(dimension);
  return unionQuery(
    range,
    ([from, to]) => ({
      sql: `SELECT date, value, requests, bandwidth_bytes FROM analytics_daily_dimensions
        WHERE owner = ? AND dimension = ? AND date >= ? AND date <= ?`,
      params: [owner, dimension, from, to],
    }),
    ([from, to]) => ({
      sql: `SELECT date, ${value} AS value, requests, bandwidth_bytes FROM analytics_daily
        WHERE owner = ? AND date >= ? AND date <= ? AND image_id != '' ${filter}`,
      params: [owner, from, to],
    })
  );
}

/* Each day's requests and bandwidth per image and variant, for flows and request sorting */
export function imageRowsQuery(owner: string, range: AnalyticsRange): SqlFragment {
  return unionQuery(
    range,
    ([from, to]) => ({
      sql: `SELECT image_id, variant, requests, bandwidth_bytes FROM analytics_daily_images
        WHERE owner = ? AND date >= ? AND date <= ?`,
      params: [owner, from, to],
    }),
    ([from, to]) => ({
      sql: `SELECT image_id, variant, requests, bandwidth_bytes FROM analytics_daily
        WHERE owner = ? AND date >= ? AND date <= ? AND image_id != ''`,
      params: [owner, from, to],
    })
  );
}

/* Request and bandwidth rows for these images, which callers must have checked are the owner's */
export function selectedImageRowsQuery(
  owner: string,
  imageIds: string[],
  range: AnalyticsRange
): SqlFragment {
  const ids = JSON.stringify(imageIds);
  return unionQuery(
    range,
    // Listing the days lets this seek each day and image on the key, not read every image's rows
    ([from, to]) => ({
      sql: `SELECT image_id, requests, bandwidth_bytes FROM analytics_daily_images
        WHERE owner = ? AND date IN (SELECT value FROM json_each(?))
          AND image_id IN (SELECT value FROM json_each(?))`,
      params: [owner, JSON.stringify(datesBetween(from, to)), ids],
    }),
    // image_id != '' unlocks the partial image index, which an owner filter would swap out
    ([from, to]) => ({
      sql: `SELECT image_id, requests, bandwidth_bytes FROM analytics_daily
        WHERE image_id IN (SELECT value FROM json_each(?)) AND image_id != ''
          AND date >= ? AND date <= ?`,
      params: [ids, from, to],
    })
  );
}

/* Every date from one to the other, both included, or none if they're the wrong way round */
function datesBetween(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let date = from; date <= to; date = addDaysToDate(date, 1)) dates.push(date);
  return dates;
}

/* Requests and bandwidth for each value of a dimension on each day, oldest first */
export async function getDimensionByDay(
  rawDb: D1Database,
  owner: string,
  dimension: AnalyticsDimension,
  range: AnalyticsRange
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
  range: AnalyticsRange,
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

/* Clear then refill one day in both rollup tables, if the condition holds when it runs */
function replaceDayStatements(
  rawDb: D1Database,
  date: string,
  onlyIf: SqlFragment
): D1PreparedStatement[] {
  const clear = (table: string) =>
    rawDb
      .prepare(`DELETE FROM ${table} WHERE date = ? AND ${onlyIf.sql}`)
      .bind(date, ...onlyIf.params);

  // Going through each owner's totals row lets SQLite use the (owner, date) index, not a scan
  const dimensionInserts = ANALYTICS_DIMENSIONS.map((dimension) => {
    const { value, filter } = dimensionSql(dimension);
    return rawDb
      .prepare(
        `INSERT INTO analytics_daily_dimensions
           (owner, dimension, date, value, requests, bandwidth_bytes)
         SELECT owner, ?, date, ${value}, SUM(requests), SUM(bandwidth_bytes)
         FROM analytics_daily
         WHERE date = ? AND image_id != '' ${filter} AND ${onlyIf.sql}
           AND owner IN (${DAYS_OWNERS})
         GROUP BY owner, 4`
      )
      .bind(dimension, date, ...onlyIf.params, date);
  });
  const imageInsert = rawDb
    .prepare(
      `INSERT INTO analytics_daily_images
         (owner, date, image_id, variant, requests, bandwidth_bytes)
       SELECT owner, date, image_id, variant, SUM(requests), SUM(bandwidth_bytes)
       FROM analytics_daily
       WHERE date = ? AND image_id != '' AND ${onlyIf.sql}
         AND owner IN (${DAYS_OWNERS})
       GROUP BY owner, image_id, variant`
    )
    .bind(date, ...onlyIf.params, date);

  return [
    clear('analytics_daily_dimensions'),
    clear('analytics_daily_images'),
    ...dimensionInserts,
    imageInsert,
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

/* Oldest day with any analytics, read off the totals rows date index so it stays cheap */
export async function getOldestAnalyticsDate(rawDb: D1Database): Promise<string | null> {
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

/* Roll finished days into the rollup tables, one transaction each so a failure resumes */
export async function rollupAnalyticsDays(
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
    // Two deletes come first, then an insert per dimension and one for images
    const [, , ...inserts] = await rawDb.batch(rollupDayStatements(rawDb, date));
    const rows = Object.fromEntries(
      [...ANALYTICS_DIMENSIONS, 'images'].map((name, i) => [name, inserts.at(i)?.meta.changes ?? 0])
    );
    logger.info('Rolled up analytics day', { date, rows });
  }

  const progress = { ...(await getRolledUpDays(rawDb)), throughDate, oldestDate };
  if (!progress.through || progress.through < throughDate) {
    logger.warn('Analytics rollup is behind, will catch up on the next run', progress);
  } else {
    logger.info('Analytics rollup finished', progress);
  }

  return dates;
}
