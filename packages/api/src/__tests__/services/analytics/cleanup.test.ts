/**
 * Tests for trimming old analytics once it's been rolled up into monthly totals
 */

import type { DatabaseSync } from 'node:sqlite';
import { describe, it, expect } from 'vitest';
import { getDateDaysAgo } from '@/lib/analytics';
import { cleanupOldAnalyticsDaily } from '@/services/analytics/cleanup';
import { createAnalyticsDb, recordTraffic } from './helpers';

const countRows = (db: DatabaseSync, table: string, date: string) =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE date = ?`).get(date) as { n: number }).n;

describe('cleanupOldAnalyticsDaily', () => {
  it('drops old daily and breakdown rows for rolled up months, and keeps the rest', async () => {
    const { db, d1 } = createAnalyticsDb();
    const oldRolledUp = getDateDaysAgo(200);
    const oldNotRolledUp = getDateDaysAgo(120);
    const recent = getDateDaysAgo(10);
    for (const date of [oldRolledUp, oldNotRolledUp, recent]) {
      recordTraffic(db, { date });
      db.prepare(
        `INSERT INTO analytics_daily_dimensions (owner, dimension, date, value, requests)
         VALUES ('alice', 'country', ?, 'GB', 1)`
      ).run(date);
    }
    db.prepare(
      `INSERT INTO analytics_monthly (owner, year_month, requests, bandwidth_bytes)
       VALUES ('alice', ?, 1, 100)`
    ).run(oldRolledUp.slice(0, 7));

    const deleted = await cleanupOldAnalyticsDaily(d1, 90);

    expect(deleted).toBe(2);
    for (const table of ['analytics_daily', 'analytics_daily_dimensions']) {
      expect(countRows(db, table, oldRolledUp)).toBe(0);
      expect(countRows(db, table, oldNotRolledUp)).toBeGreaterThan(0);
      expect(countRows(db, table, recent)).toBeGreaterThan(0);
    }
  });
});
