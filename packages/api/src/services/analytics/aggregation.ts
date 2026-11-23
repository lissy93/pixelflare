/**
 * Analytics Service - Daily Aggregation
 *
 * Imports traffic from Analytics Engine into D1, plus the daily storage snapshot
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- D1 rows here are dynamically typed */

import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import {
  ANALYTICS_IMPORT_LAG_MINUTES,
  ANALYTICS_IMPORT_MAX_ROWS,
  ANALYTICS_IMPORT_MAX_WINDOW_MINUTES,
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
  clearMarker,
  getMarkers,
  markerHolds,
  moveMarker,
  setMarker,
  type SqlFragment,
} from './markers';
import { refreshRollupStatements } from './rollups';

// How far the import has got through Analytics Engine's traffic, as an ISO timestamp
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

/* Statements adding imported traffic to one day, then recounting each owner's totals row */
function trafficStatements(
  rawDb: D1Database,
  date: string,
  rows: TrafficRow[],
  onlyIf: SqlFragment
): D1PreparedStatement[] {
  if (rows.length === 0) return [];
  const owners = JSON.stringify([...new Set(rows.map((row) => row.owner))]);
  const statements: D1PreparedStatement[] = [];

  // Rows go in as JSON chunks, so a busy slice is a handful of statements rather than thousands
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

/* Oldest day the import may still add traffic to, so every day before it is final */
export async function getOldestOpenDate(rawDb: D1Database, today: string): Promise<string> {
  const markers = await getMarkers(rawDb, [LIVE_IMPORTED_UNTIL_KEY]);
  const importedUntil = markers.get(LIVE_IMPORTED_UNTIL_KEY);
  const importing = importedUntil && dateOf(new Date(importedUntil));
  return importing && importing < today ? importing : today;
}

/* Add the traffic since the last run, keeping stats live without a D1 write per image request */
export async function importLiveTraffic(
  env: Env,
  credentials: AnalyticsEngineCredentials | null,
  rawDb: D1Database,
  now: Date
): Promise<number> {
  // Realtime writes already cover each day, and the clock restarts if they're ever turned off
  if (isRealtimeAnalyticsEnabled(env)) {
    await clearMarker(rawDb, LIVE_IMPORTED_UNTIL_KEY).run();
    return 0;
  }

  const latest = new Date(now.getTime() - ANALYTICS_IMPORT_LAG_MINUTES * MINUTE_MS);
  latest.setUTCSeconds(0, 0);
  const lastUntil = (await getMarkers(rawDb, [LIVE_IMPORTED_UNTIL_KEY])).get(
    LIVE_IMPORTED_UNTIL_KEY
  );

  // The first run starts the clock from now, as realtime writes may have only just stopped
  if (!lastUntil) {
    const start = new Date(Math.ceil(now.getTime() / MINUTE_MS) * MINUTE_MS);
    await setMarker(rawDb, LIVE_IMPORTED_UNTIL_KEY, start.toISOString(), 'MAX').run();
    return 0;
  }
  // Without credentials the clock just waits, and catches up once they're added
  if (!credentials) return 0;

  // Each run takes one capped slice of one day, so catching up after a gap stays a few small writes
  const from = new Date(lastUntil);
  const date = dateOf(from);
  let until = new Date(
    Math.min(
      latest.getTime(),
      from.getTime() + ANALYTICS_IMPORT_MAX_WINDOW_MINUTES * MINUTE_MS,
      startOfDay(addDaysToDate(date, 1)).getTime()
    )
  );
  if (from >= until) return 0;

  // A busy slice is halved until it fits, down to a single minute
  let rows = await queryTraffic(credentials, from, until);
  while (rows.length > ANALYTICS_IMPORT_MAX_ROWS && until.getTime() - from.getTime() > MINUTE_MS) {
    const minutes = Math.ceil((until.getTime() - from.getTime()) / MINUTE_MS / 2);
    until = new Date(from.getTime() + minutes * MINUTE_MS);
    rows = await queryTraffic(credentials, from, until);
  }
  if (rows.length > ANALYTICS_IMPORT_MAX_ROWS) {
    logger.warn('A single minute of traffic is over the import row limit', {
      from,
      rows: rows.length,
    });
  }

  // Gated on the marker still being where this run started, so overlapping runs never double up
  await rawDb.batch([
    ...trafficStatements(rawDb, date, rows, markerHolds(LIVE_IMPORTED_UNTIL_KEY, lastUntil)),
    ...refreshRollupStatements(rawDb, date),
    moveMarker(rawDb, LIVE_IMPORTED_UNTIL_KEY, lastUntil, until.toISOString()),
  ]);
  logger.info('Imported live analytics', {
    from,
    until,
    rows: rows.length,
    caughtUp: until.getTime() === latest.getTime(),
  });
  return rows.length;
}
