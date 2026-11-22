/**
 * Tests for importing traffic from Analytics Engine into D1
 */

import type { DatabaseSync } from 'node:sqlite';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { getDateDaysAgo } from '@/lib/analytics';
import { queryTraffic, type TrafficRow } from '@/lib/analytics-engine';
import {
  importAnalyticsDay,
  importLiveTraffic,
  importNextFinishedDay,
} from '@/services/analytics/aggregation';
import { getRolledUpDays, rollupAnalyticsDays } from '@/services/analytics/rollups';
import { createSqliteD1 } from '../../utils/sqlite-d1';
import { dimensionRows, imageRollupRows, recordTraffic, setRolledUp } from './helpers';

vi.mock('@/lib/analytics-engine', () => ({ queryTraffic: vi.fn() }));

const credentials = { accountId: 'acc', apiToken: 'token' };
const yesterday = getDateDaysAgo(1);
const liveEnv = { ANALYTICS_REALTIME_ENABLED: 'false' } as Env;

const traffic = (imageId: string, country: string, requests: number): TrafficRow => ({
  owner: 'alice',
  imageId,
  variant: 'w800',
  requestedFormat: '',
  country,
  referrer: 'Direct',
  requests,
  bandwidthBytes: requests * 100,
});

/* An owner's rows for a day, totals row first */
const dayRows = (db: DatabaseSync, owner: string, date: string) =>
  db
    .prepare(
      `SELECT image_id, country, requests, bandwidth_bytes, total_images FROM analytics_daily
       WHERE owner = ? AND date = ? ORDER BY image_id, country`
    )
    .all(owner, date);

const marker = (db: DatabaseSync, key: string) =>
  (db.prepare('SELECT value FROM analytics_meta WHERE key = ?').get(key) as { value: string })
    ?.value;

beforeEach(() => vi.mocked(queryTraffic).mockReset().mockResolvedValue([]));

describe('importAnalyticsDay', () => {
  it('replaces the day with Analytics Engine data, however many times it runs', async () => {
    const { db, d1 } = createSqliteD1();
    const date = '2026-11-21';
    recordTraffic(db, { date, imageId: 'img1', country: 'GB', requests: 5 });
    recordTraffic(db, { date, owner: 'bob', country: 'US', requests: 2, bytes: 200 });
    db.prepare(
      `UPDATE analytics_daily SET total_images = 3
       WHERE owner = 'alice' AND date = ? AND image_id = ''`
    ).run(date);
    vi.mocked(queryTraffic).mockResolvedValue([traffic('img1', 'GB', 6), traffic('img2', 'FR', 1)]);

    await importAnalyticsDay(credentials, d1, date);
    await importAnalyticsDay(credentials, d1, date);

    expect(dayRows(db, 'alice', date)).toEqual([
      { image_id: '', country: '', requests: 7, bandwidth_bytes: 700, total_images: 3 },
      { image_id: 'img1', country: 'GB', requests: 6, bandwidth_bytes: 600, total_images: 0 },
      { image_id: 'img2', country: 'FR', requests: 1, bandwidth_bytes: 100, total_images: 0 },
    ]);
    expect(dayRows(db, 'bob', date).map((row) => row.requests)).toEqual([2, 2]);
  });

  it('refreshes the rollups of a day that was already rolled up, in the same go', async () => {
    const { db, d1 } = createSqliteD1();
    recordTraffic(db, { date: yesterday, imageId: 'img1', country: 'GB', requests: 5 });
    await rollupAnalyticsDays(d1, yesterday);
    vi.mocked(queryTraffic).mockResolvedValue([traffic('img1', 'GB', 6), traffic('img2', 'FR', 1)]);

    await importAnalyticsDay(credentials, d1, yesterday);

    expect(dimensionRows(db, 'alice', 'country')).toEqual([
      { date: yesterday, value: 'FR', requests: 1, bandwidth_bytes: 100 },
      { date: yesterday, value: 'GB', requests: 6, bandwidth_bytes: 600 },
    ]);
    expect(imageRollupRows(db, 'alice')).toEqual([
      { date: yesterday, image_id: 'img1', variant: 'w800', requests: 6, bandwidth_bytes: 600 },
      { date: yesterday, image_id: 'img2', variant: 'w800', requests: 1, bandwidth_bytes: 100 },
    ]);
  });

  it('leaves days outside the rolled up run to the backfill, so the run has no gaps', async () => {
    const { db, d1 } = createSqliteD1();
    setRolledUp(db, { from: getDateDaysAgo(3), through: yesterday });
    vi.mocked(queryTraffic).mockResolvedValue([traffic('img1', 'GB', 6)]);

    await importAnalyticsDay(credentials, d1, getDateDaysAgo(9));

    expect(dimensionRows(db, 'alice', 'country')).toEqual([]);
    expect(await getRolledUpDays(d1)).toEqual({ from: getDateDaysAgo(3), through: yesterday });
  });
});

describe('importNextFinishedDay', () => {
  const now = new Date('2026-11-22T12:00:00Z');
  const setLastImported = (db: DatabaseSync, date: string) =>
    db
      .prepare(
        "INSERT OR REPLACE INTO analytics_meta (key, value) VALUES ('last_aggregation_date', ?)"
      )
      .run(date);

  it('imports the oldest day not done yet, going back a week at most', async () => {
    const { db, d1 } = createSqliteD1();

    expect(await importNextFinishedDay(credentials, d1, now)).toBe('2026-11-15');
    setLastImported(db, '2026-11-19');
    expect(await importNextFinishedDay(credentials, d1, now)).toBe('2026-11-20');
    expect(queryTraffic).toHaveBeenLastCalledWith(
      credentials,
      new Date('2026-11-20T00:00:00Z'),
      new Date('2026-11-21T00:00:00Z')
    );
  });

  it('waits for a day to settle, and does nothing once up to date', async () => {
    const { db, d1 } = createSqliteD1();

    setLastImported(db, '2026-11-20');
    expect(await importNextFinishedDay(credentials, d1, new Date('2026-11-22T00:30:00Z'))).toBe(
      null
    );
    setLastImported(db, '2026-11-21');
    expect(await importNextFinishedDay(credentials, d1, now)).toBe(null);
    expect(queryTraffic).not.toHaveBeenCalled();
  });
});

describe('importLiveTraffic', () => {
  it('starts the clock on its first run, then adds each new stretch to today', async () => {
    const { db, d1 } = createSqliteD1();

    expect(
      await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:00:30Z'))
    ).toBe(0);
    expect(queryTraffic).not.toHaveBeenCalled();

    vi.mocked(queryTraffic).mockResolvedValueOnce([traffic('img1', 'GB', 2)]);
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:15:30Z'));
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:15:30Z'));
    vi.mocked(queryTraffic).mockResolvedValueOnce([traffic('img1', 'GB', 3)]);
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:30:30Z'));

    expect(vi.mocked(queryTraffic).mock.calls.map(([, from, to]) => [from, to])).toEqual([
      [new Date('2026-11-22T11:50:00Z'), new Date('2026-11-22T12:05:00Z')],
      [new Date('2026-11-22T12:05:00Z'), new Date('2026-11-22T12:20:00Z')],
    ]);
    expect(dayRows(db, 'alice', '2026-11-22').map((row) => row.requests)).toEqual([5, 5]);
  });

  it('lets only one of two overlapping runs import, so nothing is doubled or skipped', async () => {
    const { db, d1 } = createSqliteD1();
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:00:30Z'));
    vi.mocked(queryTraffic).mockResolvedValue([traffic('img1', 'GB', 2)]);

    await Promise.all([
      importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:15:30Z')),
      importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:30:30Z')),
    ]);
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:45:30Z'));

    expect(vi.mocked(queryTraffic).mock.calls.at(-1)?.slice(1)).toEqual([
      new Date('2026-11-22T12:05:00Z'),
      new Date('2026-11-22T12:35:00Z'),
    ]);
    expect(dayRows(db, 'alice', '2026-11-22').map((row) => row.requests)).toEqual([4, 4]);
  });

  it('starts a new day at midnight, leaving the rest of yesterday to the day import', async () => {
    const { db, d1 } = createSqliteD1();
    db.prepare("INSERT INTO analytics_meta (key, value) VALUES ('live_imported_until', ?)").run(
      '2026-11-21T23:50:00.000Z'
    );

    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T00:25:00Z'));

    expect(queryTraffic).toHaveBeenCalledWith(
      credentials,
      new Date('2026-11-22T00:00:00Z'),
      new Date('2026-11-22T00:15:00Z')
    );
  });

  it('leaves today to realtime writes while they are on', async () => {
    const { db, d1 } = createSqliteD1();
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:00:00Z'));

    await importLiveTraffic({} as Env, credentials, d1, new Date('2026-11-22T12:15:00Z'));

    expect(queryTraffic).not.toHaveBeenCalled();
    expect(marker(db, 'live_imported_until')).toBeUndefined();
  });
});
