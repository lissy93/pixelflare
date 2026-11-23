/**
 * Tests for rolling finished months into monthly totals and trimming old daily analytics
 */

import type { DatabaseSync } from 'node:sqlite';
import { describe, it, expect } from 'vitest';
import { ANALYTICS_CLEANUP_CHUNK_ROWS, ANALYTICS_CLEANUP_MAX_CHUNKS } from '@pixflare/config';
import { cleanupOldAnalytics, rollupSettledMonth } from '@/services/analytics';
import { createSqliteD1 } from '../../utils/sqlite-d1';
import { recordBusyDay, recordTraffic, setImportedUntil } from './helpers';

const today = '2026-11-22';

const ROLLUP_TABLES = ['analytics_daily_dimensions', 'analytics_daily_images'];

const countRows = (db: DatabaseSync, table: string, date: string) =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE date = ?`).get(date) as { n: number }).n;

const monthlyRows = (db: DatabaseSync) =>
  db
    .prepare('SELECT owner, year_month, requests FROM analytics_monthly ORDER BY year_month, owner')
    .all();

function setRolledUpThrough(db: DatabaseSync, month: string): void {
  db.prepare("INSERT INTO analytics_meta (key, value) VALUES ('monthly_rolled_up_through', ?)").run(
    month
  );
}

/* A day of traffic plus its rollup rows, like a day the dashboard rollup has been through */
function recordRolledUpDay(db: DatabaseSync, date: string): void {
  recordTraffic(db, { date });
  db.prepare(
    `INSERT INTO analytics_daily_dimensions (owner, dimension, date, value, requests)
     VALUES ('alice', 'country', ?, 'GB', 1)`
  ).run(date);
  db.prepare(
    `INSERT INTO analytics_daily_images (owner, date, image_id, variant, requests)
     VALUES ('alice', ?, 'img1', 'w800', 1)`
  ).run(date);
}

describe('rollupSettledMonth', () => {
  it('rolls up one finished month per run, once the import has moved past it', async () => {
    const { db, d1 } = createSqliteD1();
    recordTraffic(db, { date: '2026-09-10', requests: 2 });
    recordTraffic(db, { date: '2026-09-20', requests: 3 });
    recordTraffic(db, { date: '2026-09-15', owner: 'bob', requests: 7 });
    recordTraffic(db, { date: '2026-10-31', requests: 4 });

    // The import is still adding the last few minutes of the 31st
    setImportedUntil(db, '2026-10-31T23:50:00.000Z');
    expect(await rollupSettledMonth(d1, '2026-11-01')).toBe('2026-09');
    expect(await rollupSettledMonth(d1, '2026-11-01')).toBeNull();
    setImportedUntil(db, '2026-11-01T00:00:00.000Z');
    expect(await rollupSettledMonth(d1, '2026-11-01')).toBe('2026-10');

    expect(monthlyRows(db)).toEqual([
      { owner: 'alice', year_month: '2026-09', requests: 5 },
      { owner: 'bob', year_month: '2026-09', requests: 7 },
      { owner: 'alice', year_month: '2026-10', requests: 4 },
    ]);
  });

  it('keeps a month the old import rolled up, as its days may have gone since', async () => {
    const { db, d1 } = createSqliteD1();
    recordTraffic(db, { date: '2026-09-10', requests: 2 });
    recordTraffic(db, { date: '2026-09-10', owner: 'bob', requests: 7 });
    db.prepare(
      `INSERT INTO analytics_monthly (owner, year_month, requests, bandwidth_bytes)
       VALUES ('alice', '2026-09', 99, 0)`
    ).run();

    await rollupSettledMonth(d1, today);

    expect(monthlyRows(db)).toEqual([
      { owner: 'alice', year_month: '2026-09', requests: 99 },
      { owner: 'bob', year_month: '2026-09', requests: 7 },
    ]);
  });

  it('does nothing before there are any analytics', async () => {
    const { db, d1 } = createSqliteD1();

    expect(await rollupSettledMonth(d1, today)).toBeNull();
    expect(monthlyRows(db)).toEqual([]);
  });
});

describe('cleanupOldAnalytics', () => {
  it('removes whole months past the retention window, along with their rollups', async () => {
    const { db, d1 } = createSqliteD1();
    const days = ['2026-07-15', '2026-07-31', '2026-08-02', '2026-11-01'];
    days.forEach((date) => recordRolledUpDay(db, date));
    setRolledUpThrough(db, '2026-09');

    // 90 days back is 24 August, so July goes and August stays whole
    const removed = await cleanupOldAnalytics(d1, 90, '2026-11-22');

    expect(removed).toBe(8);
    for (const table of ['analytics_daily', ...ROLLUP_TABLES]) {
      expect(days.map((date) => countRows(db, table, date) > 0)).toEqual([
        false,
        false,
        true,
        true,
      ]);
    }
  });

  it("keeps a month past the retention window until it's in the monthly totals", async () => {
    const { db, d1 } = createSqliteD1();
    recordRolledUpDay(db, '2026-05-10');
    recordRolledUpDay(db, '2026-06-10');
    setRolledUpThrough(db, '2026-05');

    await cleanupOldAnalytics(d1, 90, '2026-11-22');

    expect(countRows(db, 'analytics_daily', '2026-05-10')).toBe(0);
    expect(countRows(db, 'analytics_daily', '2026-06-10')).toBeGreaterThan(0);
  });

  it("removes an old day's rollup rows even once its daily rows have gone", async () => {
    const { db, d1 } = createSqliteD1();
    recordRolledUpDay(db, '2026-07-15');
    db.prepare("DELETE FROM analytics_daily WHERE date = '2026-07-15'").run();
    setRolledUpThrough(db, '2026-09');

    await cleanupOldAnalytics(d1, 90, '2026-11-22');

    for (const table of ROLLUP_TABLES) expect(countRows(db, table, '2026-07-15')).toBe(0);
  });

  it('does nothing before any month is rolled up', async () => {
    const { db, d1 } = createSqliteD1();
    recordRolledUpDay(db, '2025-01-10');

    expect(await cleanupOldAnalytics(d1, 90, '2026-11-22')).toBe(0);
    expect(countRows(db, 'analytics_daily', '2025-01-10')).toBeGreaterThan(0);
  });

  it('clears a big day over a few runs, keeping its totals row until last', async () => {
    const { db, d1 } = createSqliteD1();
    const date = '2026-01-10';
    const rows = ANALYTICS_CLEANUP_CHUNK_ROWS * ANALYTICS_CLEANUP_MAX_CHUNKS;
    recordBusyDay(db, date, rows);
    setRolledUpThrough(db, '2026-01');

    const firstRun = await cleanupOldAnalytics(d1, 90, '2026-11-22');

    // The busy rows plus the day's image and totals rows from its normal traffic
    expect(firstRun).toBeLessThan(rows + 2);
    expect(countRows(db, 'analytics_daily', date)).toBe(rows + 2 - firstRun);
    expect(
      db
        .prepare("SELECT 1 FROM analytics_daily WHERE date = ? AND image_id = '' AND variant = ''")
        .get(date)
    ).toBeDefined();

    await cleanupOldAnalytics(d1, 90, '2026-11-22');
    expect(countRows(db, 'analytics_daily', date)).toBe(0);
  });
});
