/**
 * Tests for the scheduled analytics job
 */

import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { queryTraffic } from '@/lib/analytics-engine';
import { handleScheduledAggregation } from '@/scheduled/aggregate-analytics';
import { snapshotStorageToD1 } from '@/services/analytics';
import { dimensionRows, recordTraffic, setImportedUntil } from '../services/analytics/helpers';
import { createSqliteD1 } from '../utils/sqlite-d1';

vi.mock('@/lib/analytics-engine', () => ({ queryTraffic: vi.fn() }));
vi.mock('@/services/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/analytics')>()),
  snapshotStorageToD1: vi.fn().mockResolvedValue(0),
}));

const now = new Date('2026-11-22T12:00:00Z');
const nextRun = new Date('2026-11-22T12:15:00Z');
const yesterday = '2026-11-21';
const importEnv = {
  ANALYTICS: {},
  ANALYTICS_REALTIME_ENABLED: 'false',
  CLOUDFLARE_ACCOUNT_ID: 'acc',
  CLOUDFLARE_API_TOKEN: 'token',
};

/* Analytics db whose import has got as far as a quarter to twelve today */
function setUp(env: object) {
  const { db, d1 } = createSqliteD1();
  setImportedUntil(db, '2026-11-22T11:45:00.000Z');
  return { db, env: { DB: d1, ...env } as unknown as Env };
}

beforeEach(() => {
  vi.mocked(queryTraffic).mockReset().mockResolvedValue([]);
  vi.mocked(snapshotStorageToD1).mockClear();
});
afterEach(() => vi.restoreAllMocks());

describe('handleScheduledAggregation', () => {
  it('imports new traffic, rolls up finished days and does the housekeeping', async () => {
    const { db, env } = setUp(importEnv);
    recordTraffic(db, { date: yesterday, requests: 4, bytes: 400 });
    vi.mocked(queryTraffic).mockResolvedValueOnce([
      {
        owner: 'alice',
        imageId: 'img1',
        variant: 'w800',
        requestedFormat: '',
        country: 'FR',
        referrer: 'Direct',
        requests: 1,
        bandwidthBytes: 100,
      },
    ]);

    const result = await handleScheduledAggregation(env, now);

    expect(result).toMatchObject({ liveRows: 1, housekeeping: true });
    expect(dimensionRows(db, 'alice', 'country')).toEqual([
      { date: yesterday, value: 'GB', requests: 4, bandwidth_bytes: 400 },
    ]);
    expect(snapshotStorageToD1).toHaveBeenCalledWith(env.DB, yesterday);
  });

  it('still rolls up and tidies up when the Analytics Engine import fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { db, env } = setUp(importEnv);
    recordTraffic(db, { date: yesterday, requests: 2, bytes: 200 });
    vi.mocked(queryTraffic).mockRejectedValue(new Error('Analytics Engine query failed: 500'));

    const result = await handleScheduledAggregation(env, now);

    expect(result).toMatchObject({ liveRows: undefined, housekeeping: true });
    expect(dimensionRows(db, 'alice', 'country')).toHaveLength(1);
  });

  it("leaves yesterday out of the rollup while the import's still working through it", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { db, env } = setUp(importEnv);
    setImportedUntil(db, `${yesterday}T23:30:00.000Z`);
    recordTraffic(db, { date: yesterday });
    vi.mocked(queryTraffic).mockRejectedValue(new Error('Analytics Engine query failed: 500'));

    await handleScheduledAggregation(env, now);

    expect(dimensionRows(db, 'alice', 'country')).toEqual([]);
  });

  it('works from realtime rows alone without Analytics Engine credentials', async () => {
    const { db, env } = setUp({ ANALYTICS: {} });
    recordTraffic(db, { date: yesterday, requests: 2, bytes: 200 });

    await handleScheduledAggregation(env, now);

    expect(queryTraffic).not.toHaveBeenCalled();
    expect(dimensionRows(db, 'alice', 'country')).toHaveLength(1);
    // Realtime covers everything, so the import's old place is dropped rather than resumed later
    expect(db.prepare("SELECT 1 FROM analytics_meta WHERE key = 'live_imported_until'").get()).toBe(
      undefined
    );
  });

  it('only does the housekeeping once a day', async () => {
    const { env } = setUp(importEnv);

    await handleScheduledAggregation(env, now);
    const second = await handleScheduledAggregation(env, nextRun);

    expect(second.housekeeping).toBe(false);
    expect(snapshotStorageToD1).toHaveBeenCalledTimes(1);
  });

  it('retries a failed storage snapshot on the next run', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { env } = setUp(importEnv);
    vi.mocked(snapshotStorageToD1).mockRejectedValueOnce(new Error('D1 DB is overloaded'));

    const first = await handleScheduledAggregation(env, now);
    const second = await handleScheduledAggregation(env, nextRun);

    expect([first.housekeeping, second.housekeeping]).toEqual([false, true]);
  });

  it('rolls up finished months and trims what has passed the retention window', async () => {
    const { db, env } = setUp({ ...importEnv, ANALYTICS_RETENTION_DAYS: '30' });
    recordTraffic(db, { date: '2026-09-10', requests: 2 });

    const result = await handleScheduledAggregation(env, now);

    expect(result).toMatchObject({ rolledUpMonth: '2026-09', removedRows: 2 });
    expect(db.prepare('SELECT owner, year_month, requests FROM analytics_monthly').all()).toEqual([
      { owner: 'alice', year_month: '2026-09', requests: 2 },
    ]);
  });

  it('does nothing when analytics is turned off', async () => {
    const { db, env } = setUp({});
    recordTraffic(db, { date: yesterday });

    expect(await handleScheduledAggregation(env, now)).toEqual({});
    expect(dimensionRows(db, 'alice', 'country')).toEqual([]);
  });
});
