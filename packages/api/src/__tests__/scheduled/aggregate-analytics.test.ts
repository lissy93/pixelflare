/**
 * Tests for the scheduled analytics job
 */

import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { queryTraffic } from '@/lib/analytics-engine';
import { handleScheduledAggregation } from '@/scheduled/aggregate-analytics';
import { snapshotStorageToD1 } from '@/services/analytics';
import { cleanupOldAnalyticsDaily } from '@/services/analytics/cleanup';
import { dimensionRows, recordTraffic } from '../services/analytics/helpers';
import { createSqliteD1 } from '../utils/sqlite-d1';

vi.mock('@/lib/analytics-engine', () => ({ queryTraffic: vi.fn() }));
vi.mock('@/services/analytics/cleanup', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/analytics/cleanup')>();
  return { cleanupOldAnalyticsDaily: vi.fn(actual.cleanupOldAnalyticsDaily) };
});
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

/* Analytics db that's imported everything up to the day before yesterday */
function setUp(env: object) {
  const { db, d1 } = createSqliteD1();
  db.prepare(
    "INSERT OR REPLACE INTO analytics_meta (key, value) VALUES ('last_aggregation_date', ?)"
  ).run('2026-11-20');
  return { db, env: { DB: d1, ...env } as unknown as Env };
}

beforeEach(() => {
  vi.mocked(queryTraffic).mockReset().mockResolvedValue([]);
  vi.mocked(snapshotStorageToD1).mockClear();
  vi.mocked(cleanupOldAnalyticsDaily).mockClear();
});
afterEach(() => vi.restoreAllMocks());

describe('handleScheduledAggregation', () => {
  it('imports yesterday, rolls it up and does the daily housekeeping', async () => {
    const { db, env } = setUp(importEnv);
    vi.mocked(queryTraffic).mockResolvedValueOnce([
      {
        owner: 'alice',
        imageId: 'img1',
        variant: 'w800',
        requestedFormat: '',
        country: 'GB',
        referrer: 'Direct',
        requests: 4,
        bandwidthBytes: 400,
      },
    ]);

    const result = await handleScheduledAggregation(env, now);

    expect(result).toMatchObject({ importedDay: yesterday, housekeeping: true });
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

    expect(result).toMatchObject({ importedDay: undefined, housekeeping: true });
    expect(dimensionRows(db, 'alice', 'country')).toHaveLength(1);
  });

  it('works from realtime rows alone without Analytics Engine credentials', async () => {
    const { db, env } = setUp({ ANALYTICS: {} });
    recordTraffic(db, { date: yesterday, requests: 2, bytes: 200 });

    await handleScheduledAggregation(env, now);

    expect(queryTraffic).not.toHaveBeenCalled();
    expect(dimensionRows(db, 'alice', 'country')).toHaveLength(1);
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

  it('leaves a failed cleanup for tomorrow instead of retrying it every run', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { env } = setUp(importEnv);
    vi.mocked(cleanupOldAnalyticsDaily).mockRejectedValueOnce(new Error('D1 DB is overloaded'));

    const first = await handleScheduledAggregation(env, now);
    const second = await handleScheduledAggregation(env, nextRun);

    expect([first.housekeeping, second.housekeeping]).toEqual([true, false]);
    expect(cleanupOldAnalyticsDaily).toHaveBeenCalledTimes(1);
  });

  it('does nothing when analytics is turned off', async () => {
    const { db, env } = setUp({});
    recordTraffic(db, { date: yesterday });

    expect(await handleScheduledAggregation(env, now)).toEqual({});
    expect(dimensionRows(db, 'alice', 'country')).toEqual([]);
  });
});
