/**
 * Analytics Service - Daily Aggregation
 *
 * Imports traffic from Analytics Engine into D1, plus the daily storage snapshot
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- D1 rows here are dynamically typed */

import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import {
  ANALYTICS_DAY_IMPORT_DELAY_MINUTES,
  ANALYTICS_IMPORT_CATCHUP_DAYS,
  ANALYTICS_IMPORT_LAG_MINUTES,
  ANALYTICS_IMPORT_WRITE_CHUNK,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import {
  addDaysToDate,
  isRealtimeAnalyticsEnabled,
  type AnalyticsEngineCredentials,
} from '@/lib/analytics';
import { queryTraffic, type TrafficRow } from '@/lib/analytics-engine';
import { logger } from '@/lib/logger';
import {
  ALWAYS,
  clearMarker,
  getMarkers,
  markerHolds,
  moveMarker,
  setMarker,
  type SqlFragment,
} from './markers';
import { refreshRollupStatements } from './rollups';

// Last day imported in full, and how far into today the live import has got
const IMPORTED_DAY_KEY = 'last_aggregation_date';
const LIVE_IMPORTED_UNTIL_KEY = 'live_imported_until';

const MINUTE_MS = 60 * 1000;
const dateOf = (time: Date) => time.toISOString().slice(0, 10);
const startOfDay = (date: string) => new Date(`${date}T00:00:00Z`);

/**
 * Snapshot current storage usage (total_images, total_bytes) into analytics_daily for all owners.
 * Called independently of Analytics Engine aggregation so it runs even when credentials are
 * missing or Analytics Engine returns no data.
 */
export async function snapshotStorageToD1(rawDb: any, date: string): Promise<number> {
  // Single query to get per-owner storage totals — avoids N serial round-trips
  const storageByOwner: any = await rawDb
    .prepare(
      `SELECT owner, COUNT(*) as total_images, COALESCE(SUM(size_bytes), 0) as total_bytes
       FROM images
       WHERE uploaded = 1 AND deleted_at IS NULL
       GROUP BY owner`
    )
    .all();

  const rows: Array<{ owner: string; total_images: number; total_bytes: number }> =
    storageByOwner.results || [];

  if (rows.length === 0) return 0;

  logger.info('Snapshotting storage for users', { count: rows.length, date });

  // Batch all upserts in a single D1 batch call
  const stmt = rawDb.prepare(
    `INSERT INTO analytics_daily (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes, total_images, total_bytes)
     VALUES (?, ?, '', '', '', '', '', 0, 0, ?, ?)
     ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
     DO UPDATE SET total_images = ?, total_bytes = ?`
  );

  await rawDb.batch(
    rows.map((r) =>
      stmt.bind(r.owner, date, r.total_images, r.total_bytes, r.total_images, r.total_bytes)
    )
  );

  return rows.length;
}

/* Statements writing imported traffic for one day, then recounting each owner's totals row */
function trafficStatements(
  rawDb: D1Database,
  date: string,
  rows: TrafficRow[],
  { replace, onlyIf = ALWAYS }: { replace: boolean; onlyIf?: SqlFragment }
): D1PreparedStatement[] {
  if (rows.length === 0) return [];
  const owners = JSON.stringify([...new Set(rows.map((row) => row.owner))]);
  const statements: D1PreparedStatement[] = [];

  // Only owners in this import are cleared, so a gap in Analytics Engine never wipes realtime rows
  if (replace) {
    statements.push(
      rawDb
        .prepare(
          `DELETE FROM analytics_daily
           WHERE date = ? AND image_id != '' AND owner IN (SELECT value FROM json_each(?))`
        )
        .bind(date, owners)
    );
  }

  // Rows go in as JSON chunks, so a busy day is a handful of statements rather than thousands
  for (let i = 0; i < rows.length; i += ANALYTICS_IMPORT_WRITE_CHUNK) {
    const chunk = rows
      .slice(i, i + ANALYTICS_IMPORT_WRITE_CHUNK)
      .map((row) => [
        row.owner,
        row.imageId,
        row.variant,
        row.requestedFormat,
        row.country,
        row.referrer,
        row.requests,
        row.bandwidthBytes,
      ]);
    statements.push(
      rawDb
        .prepare(
          `INSERT INTO analytics_daily
             (owner, date, image_id, variant, requested_format, country, referrer, requests,
              bandwidth_bytes)
           SELECT
             json_extract(value, '$[0]'), ?, json_extract(value, '$[1]'),
             json_extract(value, '$[2]'), json_extract(value, '$[3]'),
             json_extract(value, '$[4]'), json_extract(value, '$[5]'),
             json_extract(value, '$[6]'), json_extract(value, '$[7]')
           FROM json_each(?)
           WHERE ${onlyIf.sql}
           ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
           DO UPDATE SET
             requests = requests + excluded.requests,
             bandwidth_bytes = bandwidth_bytes + excluded.bandwidth_bytes`
        )
        .bind(date, JSON.stringify(chunk), ...onlyIf.params)
    );
  }

  // Recounting keeps totals exact however the rows got there, and leaves storage snapshots alone
  statements.push(
    rawDb
      .prepare(
        `INSERT INTO analytics_daily
           (owner, date, image_id, variant, requested_format, country, referrer, requests,
            bandwidth_bytes)
         SELECT owner, date, '', '', '', '', '', SUM(requests), SUM(bandwidth_bytes)
         FROM analytics_daily
         WHERE date = ? AND image_id != '' AND owner IN (SELECT value FROM json_each(?))
         GROUP BY owner
         ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
         DO UPDATE SET
           requests = excluded.requests,
           bandwidth_bytes = excluded.bandwidth_bytes`
      )
      .bind(date, owners)
  );

  return statements;
}

/* Replace a finished day with what Analytics Engine recorded, so a rerun never double counts */
export async function importAnalyticsDay(
  credentials: AnalyticsEngineCredentials,
  rawDb: D1Database,
  date: string
): Promise<number> {
  const rows = await queryTraffic(
    credentials,
    startOfDay(date),
    startOfDay(addDaysToDate(date, 1))
  );

  await rawDb.batch([
    ...trafficStatements(rawDb, date, rows, { replace: true }),
    ...refreshRollupStatements(rawDb, date),
    setMarker(rawDb, IMPORTED_DAY_KEY, date, 'MAX'),
  ]);
  logger.info('Imported a day of analytics', { date, rows: rows.length });
  return rows.length;
}

/* Days before this have finished, once Analytics Engine has had a while to catch up on them */
function settledDate(now: Date): string {
  return dateOf(new Date(now.getTime() - ANALYTICS_DAY_IMPORT_DELAY_MINUTES * MINUTE_MS));
}

/* Oldest day the import may still rewrite, as it goes back a week for any day it missed */
export function oldestImportableDate(now: Date): string {
  return addDaysToDate(settledDate(now), -ANALYTICS_IMPORT_CATCHUP_DAYS);
}

/* Import the oldest finished day not yet imported, one per run so each run stays light */
export async function importNextFinishedDay(
  credentials: AnalyticsEngineCredentials,
  rawDb: D1Database,
  now: Date
): Promise<string | null> {
  const lastFinished = addDaysToDate(settledDate(now), -1);
  const earliest = oldestImportableDate(now);

  const lastImported = (await getMarkers(rawDb, [IMPORTED_DAY_KEY])).get(IMPORTED_DAY_KEY);
  const nextDay = lastImported ? addDaysToDate(lastImported, 1) : earliest;
  const date = nextDay > earliest ? nextDay : earliest;
  if (date > lastFinished) return null;

  await importAnalyticsDay(credentials, rawDb, date);
  return date;
}

/* Add traffic since the last run to today's rows, keeping stats live without per-request writes */
export async function importLiveTraffic(
  env: Env,
  credentials: AnalyticsEngineCredentials,
  rawDb: D1Database,
  now: Date
): Promise<number> {
  // Realtime writes already cover today, and the clock restarts if they're ever turned off
  if (isRealtimeAnalyticsEnabled(env)) {
    await clearMarker(rawDb, LIVE_IMPORTED_UNTIL_KEY).run();
    return 0;
  }

  const until = new Date(now.getTime() - ANALYTICS_IMPORT_LAG_MINUTES * MINUTE_MS);
  until.setUTCSeconds(0, 0);
  const lastUntil = (await getMarkers(rawDb, [LIVE_IMPORTED_UNTIL_KEY])).get(
    LIVE_IMPORTED_UNTIL_KEY
  );

  // The first run only starts the clock, earlier traffic arrives with the full day import
  if (!lastUntil) {
    await setMarker(rawDb, LIVE_IMPORTED_UNTIL_KEY, until.toISOString(), 'MAX').run();
    return 0;
  }

  // Each day's rows start fresh at midnight, as the day import covers the rest of yesterday
  const date = dateOf(until);
  const from = new Date(Math.max(new Date(lastUntil).getTime(), startOfDay(date).getTime()));
  if (from >= until) return 0;

  const rows = await queryTraffic(credentials, from, until);
  // Gated on the marker still being where this run started, so overlapping runs never double up
  await rawDb.batch([
    ...trafficStatements(rawDb, date, rows, {
      replace: false,
      onlyIf: markerHolds(LIVE_IMPORTED_UNTIL_KEY, lastUntil),
    }),
    ...refreshRollupStatements(rawDb, date),
    moveMarker(rawDb, LIVE_IMPORTED_UNTIL_KEY, lastUntil, until.toISOString()),
  ]);
  logger.info('Imported live analytics', { from, until, rows: rows.length });
  return rows.length;
}
