/**
 * Shared fixtures for the analytics service tests
 */

import type { DatabaseSync } from 'node:sqlite';
import type { RolledUpDays } from '@/services/analytics/rollups';

export interface Traffic {
  date: string;
  owner?: string;
  imageId?: string;
  variant?: string;
  format?: string;
  country?: string;
  referrer?: string;
  requests?: number;
  bytes?: number;
}

/* Add an image and the user it belongs to, so queries that join images can find it */
export function insertImage(db: DatabaseSync, id: string, owner = 'alice'): void {
  const created = '2026-01-01T00:00:00Z';
  db.prepare('INSERT OR IGNORE INTO users (owner, created_at, updated_at) VALUES (?, ?, ?)').run(
    owner,
    created,
    created
  );
  db.prepare(
    `INSERT INTO images (id, owner, album_slug, filename, created_at, updated_at)
     VALUES (?, ?, 'holidays', ?, ?, ?)`
  ).run(id, owner, `${id}.jpg`, created, created);
}

/* Record traffic like the real writers, bumping the image row and the owner's totals row */
export function recordTraffic(db: DatabaseSync, traffic: Traffic): void {
  const {
    date,
    owner = 'alice',
    imageId = 'img1',
    variant = 'w800',
    format = '',
    country = 'GB',
    referrer = 'Direct',
    requests = 1,
    bytes = 100,
  } = traffic;

  const upsert = db.prepare(
    `INSERT INTO analytics_daily
       (owner, date, image_id, variant, requested_format, country, referrer, requests,
        bandwidth_bytes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
     DO UPDATE SET
       requests = requests + excluded.requests,
       bandwidth_bytes = bandwidth_bytes + excluded.bandwidth_bytes`
  );
  upsert.run(owner, date, imageId, variant, format, country, referrer, requests, bytes);
  upsert.run(owner, date, '', '', '', '', '', requests, bytes);
}

/* A day with so many image rows that one cleanup run can't get through them all */
export function recordBusyDay(db: DatabaseSync, date: string, rows: number): void {
  recordTraffic(db, { date });
  db.prepare(
    `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?)
     INSERT INTO analytics_daily (owner, date, image_id, variant, requests)
     SELECT 'alice', ?, 'busy' || i, 'w800', 1 FROM n`
  ).run(rows, date);
}

/* Set how far the Analytics Engine import has got */
export function setImportedUntil(db: DatabaseSync, time: string): void {
  db.prepare(
    "INSERT OR REPLACE INTO analytics_meta (key, value) VALUES ('live_imported_until', ?)"
  ).run(time);
}

/* Set the rolled up run directly, to set up a missed night */
export function setRolledUp(db: DatabaseSync, { from, through }: RolledUpDays): void {
  const upsert = db.prepare('INSERT OR REPLACE INTO analytics_meta (key, value) VALUES (?, ?)');
  upsert.run('dimensions_rolled_up_from', from);
  upsert.run('dimensions_rolled_up_through', through);
}

/* Rolled up rows for one owner and dimension, for comparing against expected totals */
export function dimensionRows(db: DatabaseSync, owner: string, dimension: string) {
  return db
    .prepare(
      `SELECT date, value, requests, bandwidth_bytes FROM analytics_daily_dimensions
       WHERE owner = ? AND dimension = ? ORDER BY date, value`
    )
    .all(owner, dimension);
}

/* Rolled up per-image rows for one owner */
export function imageRollupRows(db: DatabaseSync, owner: string) {
  return db
    .prepare(
      `SELECT date, image_id, variant, requests, bandwidth_bytes FROM analytics_daily_images
       WHERE owner = ? ORDER BY date, image_id, variant`
    )
    .all(owner);
}
