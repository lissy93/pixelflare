/**
 * Tests for importing traffic from Analytics Engine into D1
 */

import type { DatabaseSync } from 'node:sqlite';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ANALYTICS_IMPORT_MAX_ROWS, ANALYTICS_IMPORT_MAX_WINDOW_MINUTES } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { queryTraffic, type TrafficRow } from '@/lib/analytics-engine';
import { getOldestOpenDate, importLiveTraffic } from '@/services/analytics/aggregation';
import { getRolledUpDays, rollupAnalyticsDays } from '@/services/analytics/rollups';
import { createSqliteD1 } from '../../utils/sqlite-d1';
import {
  dimensionRows,
  imageRollupRows,
  recordTraffic,
  setImportedUntil,
  setRolledUp,
} from './helpers';

vi.mock('@/lib/analytics-engine', () => ({ queryTraffic: vi.fn() }));

const credentials = { accountId: 'acc', apiToken: 'token' };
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

const importedWindows = () => vi.mocked(queryTraffic).mock.calls.map(([, from, to]) => [from, to]);

beforeEach(() => {
  vi.mocked(queryTraffic).mockReset().mockResolvedValue([]);
});

describe('importLiveTraffic', () => {
  it('starts the clock on its first run, then adds each new stretch to today', async () => {
    const { db, d1 } = createSqliteD1();

    expect(
      await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:00:30Z'))
    ).toBe(0);
    expect(queryTraffic).not.toHaveBeenCalled();
    // Never before the run itself, as realtime writes may have counted anything earlier
    expect(marker(db, 'live_imported_until')).toBe('2026-11-22T12:01:00.000Z');

    vi.mocked(queryTraffic).mockResolvedValueOnce([traffic('img1', 'GB', 2)]);
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:15:30Z'));
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:15:30Z'));
    vi.mocked(queryTraffic).mockResolvedValueOnce([traffic('img1', 'GB', 3)]);
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:30:30Z'));

    expect(importedWindows()).toEqual([
      [new Date('2026-11-22T12:01:00Z'), new Date('2026-11-22T12:05:00Z')],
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

  it('finishes off yesterday before moving on to today', async () => {
    const { db, d1 } = createSqliteD1();
    setImportedUntil(db, '2026-11-21T23:50:00.000Z');
    vi.mocked(queryTraffic)
      .mockResolvedValueOnce([traffic('img1', 'GB', 2)])
      .mockResolvedValueOnce([traffic('img1', 'GB', 3)]);

    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T00:25:00Z'));
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T00:25:00Z'));

    expect(importedWindows()).toEqual([
      [new Date('2026-11-21T23:50:00Z'), new Date('2026-11-22T00:00:00Z')],
      [new Date('2026-11-22T00:00:00Z'), new Date('2026-11-22T00:15:00Z')],
    ]);
    expect(dayRows(db, 'alice', '2026-11-21').map((row) => row.requests)).toEqual([2, 2]);
    expect(dayRows(db, 'alice', '2026-11-22').map((row) => row.requests)).toEqual([3, 3]);
  });

  it('catches up after a gap a capped slice at a time', async () => {
    const { db, d1 } = createSqliteD1();
    const from = new Date('2026-11-22T06:00:00Z');
    setImportedUntil(db, from.toISOString());

    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:00:00Z'));

    const until = new Date(from.getTime() + ANALYTICS_IMPORT_MAX_WINDOW_MINUTES * 60_000);
    expect(importedWindows()).toEqual([[from, until]]);
    expect(marker(db, 'live_imported_until')).toBe(until.toISOString());
  });

  it('refreshes the rollups of a day that was already rolled up, in the same go', async () => {
    const { db, d1 } = createSqliteD1();
    recordTraffic(db, { date: '2026-11-21', imageId: 'img1', country: 'GB', requests: 5 });
    await rollupAnalyticsDays(d1, '2026-11-21');
    setImportedUntil(db, '2026-11-21T23:50:00.000Z');
    vi.mocked(queryTraffic).mockResolvedValue([traffic('img2', 'FR', 1)]);

    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T00:25:00Z'));

    expect(dimensionRows(db, 'alice', 'country')).toEqual([
      { date: '2026-11-21', value: 'FR', requests: 1, bandwidth_bytes: 100 },
      { date: '2026-11-21', value: 'GB', requests: 5, bandwidth_bytes: 100 },
    ]);
    expect(imageRollupRows(db, 'alice')).toEqual([
      { date: '2026-11-21', image_id: 'img1', variant: 'w800', requests: 5, bandwidth_bytes: 100 },
      { date: '2026-11-21', image_id: 'img2', variant: 'w800', requests: 1, bandwidth_bytes: 100 },
    ]);
  });

  it('leaves days outside the rolled up run to the backfill, so the run has no gaps', async () => {
    const { db, d1 } = createSqliteD1();
    setRolledUp(db, { from: '2026-11-19', through: '2026-11-21' });
    setImportedUntil(db, '2026-11-22T12:00:00.000Z');
    vi.mocked(queryTraffic).mockResolvedValue([traffic('img1', 'GB', 6)]);

    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:30:00Z'));

    expect(dimensionRows(db, 'alice', 'country')).toEqual([]);
    expect(await getRolledUpDays(d1)).toEqual({ from: '2026-11-19', through: '2026-11-21' });
  });

  it('drops its place while realtime writes are on, even without credentials', async () => {
    const { db, d1 } = createSqliteD1();
    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:00:00Z'));

    await importLiveTraffic({} as Env, null, d1, new Date('2026-11-22T12:15:00Z'));

    expect(queryTraffic).not.toHaveBeenCalled();
    expect(marker(db, 'live_imported_until')).toBeUndefined();
  });

  it('keeps its place without credentials, then catches up once they are added', async () => {
    const { d1 } = createSqliteD1();
    await importLiveTraffic(liveEnv, null, d1, new Date('2026-11-22T12:00:00Z'));
    await importLiveTraffic(liveEnv, null, d1, new Date('2026-11-22T12:15:00Z'));

    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:30:00Z'));

    expect(importedWindows()).toEqual([
      [new Date('2026-11-22T12:00:00Z'), new Date('2026-11-22T12:20:00Z')],
    ]);
  });

  it('halves a busy slice until it fits under the row limit', async () => {
    const { db, d1 } = createSqliteD1();
    setImportedUntil(db, '2026-11-22T06:00:00.000Z');
    const busy = Array.from({ length: ANALYTICS_IMPORT_MAX_ROWS + 1 }, (_, i) =>
      traffic(`img${i}`, 'GB', 1)
    );
    vi.mocked(queryTraffic).mockImplementation((_, from, to) =>
      Promise.resolve(
        to.getTime() - from.getTime() > 15 * 60_000 ? busy : [traffic('img1', 'GB', 1)]
      )
    );

    await importLiveTraffic(liveEnv, credentials, d1, new Date('2026-11-22T12:00:00Z'));

    expect(importedWindows().map(([, to]) => to)).toEqual([
      new Date('2026-11-22T07:00:00Z'),
      new Date('2026-11-22T06:30:00Z'),
      new Date('2026-11-22T06:15:00Z'),
    ]);
    expect(marker(db, 'live_imported_until')).toBe('2026-11-22T06:15:00.000Z');
  });

  it('imports a single minute over the row limit anyway, rather than getting stuck', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { db, d1 } = createSqliteD1();
    setImportedUntil(db, '2026-11-22T06:00:00.000Z');
    const busy = Array.from({ length: ANALYTICS_IMPORT_MAX_ROWS + 1 }, (_, i) =>
      traffic(`img${i}`, 'GB', 1)
    );
    vi.mocked(queryTraffic).mockResolvedValue(busy);

    const imported = await importLiveTraffic(
      liveEnv,
      credentials,
      d1,
      new Date('2026-11-22T06:11:00Z')
    );

    expect(imported).toBe(busy.length);
    expect(marker(db, 'live_imported_until')).toBe('2026-11-22T06:01:00.000Z');
  });
});

describe('getOldestOpenDate', () => {
  it('is today, unless the import is still working through an earlier day', async () => {
    const { db, d1 } = createSqliteD1();
    expect(await getOldestOpenDate(d1, '2026-11-22')).toBe('2026-11-22');

    setImportedUntil(db, '2026-11-21T23:50:00.000Z');
    expect(await getOldestOpenDate(d1, '2026-11-22')).toBe('2026-11-21');

    setImportedUntil(db, '2026-11-22T00:00:00.000Z');
    expect(await getOldestOpenDate(d1, '2026-11-22')).toBe('2026-11-22');
  });
});
