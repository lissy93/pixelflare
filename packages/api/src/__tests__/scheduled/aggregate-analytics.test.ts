/**
 * Tests for the nightly analytics job
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { getDateDaysAgo } from '@/lib/analytics';
import { handleScheduledAggregation } from '@/scheduled/aggregate-analytics';
import { aggregateDailyToD1 } from '@/services/analytics';
import { createAnalyticsDb, dimensionRows, recordTraffic } from '../services/analytics/helpers';

vi.mock('@/services/analytics', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/analytics')>();
  return {
    ...actual,
    aggregateDailyToD1: vi.fn(actual.aggregateDailyToD1),
    snapshotStorageToD1: vi.fn().mockResolvedValue(0),
  };
});

const yesterday = getDateDaysAgo(1);

/* Analytics db with some traffic from yesterday, waiting to be rolled up */
function seedYesterday() {
  const analytics = createAnalyticsDb();
  recordTraffic(analytics.db, { date: yesterday, country: 'GB', requests: 4, bytes: 400 });
  return analytics;
}

afterEach(() => vi.restoreAllMocks());

describe('handleScheduledAggregation', () => {
  it('rolls yesterday into the dashboard breakdowns', async () => {
    const { db, d1 } = seedYesterday();

    await handleScheduledAggregation({ DB: d1, ANALYTICS: {} } as unknown as Env);

    expect(dimensionRows(db, 'alice', 'country')).toEqual([
      { date: yesterday, value: 'GB', requests: 4, bandwidth_bytes: 400 },
    ]);
  });

  it('still rolls up when the Analytics Engine step fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { db, d1 } = seedYesterday();
    const failure = new Error('GraphQL API error: 500');
    vi.mocked(aggregateDailyToD1).mockRejectedValueOnce(failure);

    await expect(
      handleScheduledAggregation({ DB: d1, ANALYTICS: {} } as unknown as Env)
    ).rejects.toBe(failure);
    expect(dimensionRows(db, 'alice', 'country')).toHaveLength(1);
  });

  it('skips the rollup when analytics is turned off', async () => {
    const { db, d1 } = seedYesterday();

    await handleScheduledAggregation({ DB: d1 } as unknown as Env);

    expect(dimensionRows(db, 'alice', 'country')).toEqual([]);
  });
});
