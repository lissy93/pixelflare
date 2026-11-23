/**
 * Tests for the per-dimension daily rollups behind the stats dashboard
 * Runs the real migration and SQL against an in-memory SQLite database
 */

import { describe, it, expect } from 'vitest';
import { ANALYTICS_DIMENSION_ROLLUP_MAX_DAYS as MAX_DAYS } from '@pixflare/config';
import { getDateDaysAgo } from '@/lib/analytics';
import {
  getDimensionByDay,
  getDimensionTotals,
  getRolledUpDays,
  rollupAnalyticsDays,
} from '@/services/analytics/rollups';
import { createSqliteD1 } from '../../utils/sqlite-d1';
import { dimensionRows, imageRollupRows, recordTraffic, setRolledUp } from './helpers';

const yesterday = getDateDaysAgo(1);
const today = getDateDaysAgo(0);

/* Consecutive days counting back, e.g. daysBack(1, 3) is yesterday, 2 and 3 days ago */
const daysBack = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => getDateDaysAgo(from + i));

describe('rollupAnalyticsDays', () => {
  it('totals each dimension per owner and merges both spellings of original', async () => {
    const { db, d1 } = createSqliteD1();
    recordTraffic(db, { date: yesterday, variant: '', format: '', country: 'GB', requests: 2 });
    recordTraffic(db, { date: yesterday, variant: 'original', format: 'webp', country: 'FR' });
    recordTraffic(db, {
      date: yesterday,
      imageId: 'img2',
      variant: 'w800',
      format: 'webp',
      country: 'GB',
      referrer: 'https://blog.example.com/post',
      requests: 4,
      bytes: 400,
    });
    recordTraffic(db, { date: yesterday, owner: 'bob', country: 'US', requests: 7 });

    expect(await rollupAnalyticsDays(d1, yesterday)).toEqual([yesterday]);

    const row = (value: string, requests: number, bandwidth_bytes: number) => ({
      date: yesterday,
      value,
      requests,
      bandwidth_bytes,
    });
    expect(dimensionRows(db, 'alice', 'variant')).toEqual([
      row('original', 3, 200),
      row('w800', 4, 400),
    ]);
    expect(dimensionRows(db, 'alice', 'format')).toEqual([
      row('original', 2, 100),
      row('webp', 5, 500),
    ]);
    expect(dimensionRows(db, 'alice', 'country')).toEqual([row('FR', 1, 100), row('GB', 6, 500)]);
    expect(dimensionRows(db, 'alice', 'referrer')).toEqual([
      row('Direct', 3, 200),
      row('https://blog.example.com/post', 4, 400),
    ]);
    expect(dimensionRows(db, 'bob', 'country')).toEqual([row('US', 7, 100)]);
    expect(await getRolledUpDays(d1)).toEqual({ from: yesterday, through: yesterday });
  });

  it('totals each image and variant per day', async () => {
    const { db, d1 } = createSqliteD1();
    recordTraffic(db, { date: yesterday, imageId: 'img1', country: 'GB', requests: 2 });
    recordTraffic(db, { date: yesterday, imageId: 'img1', country: 'FR', requests: 3 });
    recordTraffic(db, { date: yesterday, imageId: 'img2', variant: 'w256', requests: 1 });

    await rollupAnalyticsDays(d1, yesterday);

    expect(imageRollupRows(db, 'alice')).toEqual([
      { date: yesterday, image_id: 'img1', variant: 'w800', requests: 5, bandwidth_bytes: 200 },
      { date: yesterday, image_id: 'img2', variant: 'w256', requests: 1, bandwidth_bytes: 100 },
    ]);
  });

  it('backfills older days newest first, a few per run, back to the oldest analytics', async () => {
    const { db, d1 } = createSqliteD1();
    for (const date of daysBack(1, MAX_DAYS + 1)) {
      recordTraffic(db, { date });
    }

    expect(await rollupAnalyticsDays(d1, yesterday)).toEqual(daysBack(1, MAX_DAYS));
    expect(await rollupAnalyticsDays(d1, yesterday)).toEqual([getDateDaysAgo(MAX_DAYS + 1)]);
    expect(await getRolledUpDays(d1)).toEqual({
      from: getDateDaysAgo(MAX_DAYS + 1),
      through: yesterday,
    });
  });

  it('catches up missed nights, oldest first, before backfilling any further', async () => {
    const { db, d1 } = createSqliteD1();
    recordTraffic(db, { date: getDateDaysAgo(MAX_DAYS + 20) });
    setRolledUp(db, { from: getDateDaysAgo(MAX_DAYS + 10), through: getDateDaysAgo(MAX_DAYS + 2) });

    const missed = daysBack(2, MAX_DAYS + 1).reverse();
    expect(await rollupAnalyticsDays(d1, yesterday)).toEqual(missed);
    expect(await getRolledUpDays(d1)).toEqual({
      from: getDateDaysAgo(MAX_DAYS + 10),
      through: getDateDaysAgo(2),
    });
  });

  it("reads just the day it rolls up, rather than the owner's whole history", async () => {
    const { db, d1, watchPlans } = createSqliteD1();
    recordTraffic(db, { date: yesterday, referrer: 'https://blog.example.com/post' });
    const plans = watchPlans();

    await rollupAnalyticsDays(d1, yesterday);

    const rawReads = plans()
      .filter(({ sql }) => sql.trimStart().startsWith('INSERT INTO analytics_daily_'))
      .flatMap(({ plan }) =>
        plan.filter((step) => /^(SCAN|SEARCH) analytics_daily( |$)/.test(step))
      );
    expect(rawReads).not.toEqual([]);
    expect(rawReads.filter((step) => !step.includes('date=?'))).toEqual([]);
  });
});

describe('dimension reads', () => {
  /* Traffic before, inside and after the run of days the first rollup covers */
  async function seedAcrossTheRun() {
    const analytics = createSqliteD1();
    const seed = (date: string, country: string, requests: number) =>
      recordTraffic(analytics.db, { date, country, requests, bytes: requests * 100 });
    seed(getDateDaysAgo(MAX_DAYS + 3), 'GB', 2);
    seed(getDateDaysAgo(3), 'FR', 3);
    seed(yesterday, 'GB', 5);
    await rollupAnalyticsDays(analytics.d1, yesterday);
    seed(today, 'US', 1);
    return analytics;
  }

  it('combines the rolled up run with raw days either side of it', async () => {
    const { d1 } = await seedAcrossTheRun();
    const range = {
      startDate: getDateDaysAgo(MAX_DAYS + 5),
      endDate: today,
      rolledUp: await getRolledUpDays(d1),
    };

    expect(await getDimensionTotals(d1, 'alice', 'country', range)).toEqual([
      { value: 'GB', requests: 7, bandwidth_bytes: 700 },
      { value: 'FR', requests: 3, bandwidth_bytes: 300 },
      { value: 'US', requests: 1, bandwidth_bytes: 100 },
    ]);
    expect(await getDimensionByDay(d1, 'alice', 'country', range)).toEqual([
      { date: getDateDaysAgo(MAX_DAYS + 3), value: 'GB', requests: 2, bandwidth_bytes: 200 },
      { date: getDateDaysAgo(3), value: 'FR', requests: 3, bandwidth_bytes: 300 },
      { date: yesterday, value: 'GB', requests: 5, bandwidth_bytes: 500 },
      { date: today, value: 'US', requests: 1, bandwidth_bytes: 100 },
    ]);
  });

  it('keeps to the requested range', async () => {
    const { d1 } = await seedAcrossTheRun();
    const range = {
      startDate: getDateDaysAgo(3),
      endDate: yesterday,
      rolledUp: await getRolledUpDays(d1),
    };

    expect(await getDimensionTotals(d1, 'alice', 'country', range)).toEqual([
      { value: 'GB', requests: 5, bandwidth_bytes: 500 },
      { value: 'FR', requests: 3, bandwidth_bytes: 300 },
    ]);
  });

  it('reads everything raw before the first rollup', async () => {
    const { d1 } = await seedAcrossTheRun();
    const range = { startDate: getDateDaysAgo(MAX_DAYS + 5), endDate: today, rolledUp: null };

    const totals = await getDimensionTotals(d1, 'alice', 'country', range);

    expect(totals.map((row) => row.requests)).toEqual([7, 3, 1]);
  });

  it('returns only the busiest values when given a limit', async () => {
    const { d1 } = await seedAcrossTheRun();
    const range = {
      startDate: getDateDaysAgo(MAX_DAYS + 5),
      endDate: today,
      rolledUp: await getRolledUpDays(d1),
    };

    const top = await getDimensionTotals(d1, 'alice', 'country', range, 1);

    expect(top).toEqual([{ value: 'GB', requests: 7, bandwidth_bytes: 700 }]);
  });
});
