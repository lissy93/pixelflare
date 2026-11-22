/**
 * Shared fixtures for the analytics service tests
 */

import type { DatabaseSync } from 'node:sqlite';
import type { RolledUpDays } from '@/services/analytics/dimensions';
import { createSqliteD1 } from '../../utils/sqlite-d1';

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

/* Fresh database with just the analytics tables */
export function createAnalyticsDb() {
  return createSqliteD1([
    '008_analytics_aggregation.sql',
    '009_fix_analytics_nullable.sql',
    '010_add_referrer_tracking.sql',
    '029_add_format_tracking.sql',
    '030_add_storage_tracking.sql',
    '035_analytics_daily_dimensions.sql',
  ]);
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
