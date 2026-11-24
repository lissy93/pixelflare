/**
 * Tests for the usage stats and timeline queries behind the stats dashboard
 */

import { describe, it, expect, vi } from 'vitest';
import { ANALYTICS_CLEANUP_CHUNK_ROWS, ANALYTICS_CLEANUP_MAX_CHUNKS } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getDateDaysAgo } from '@/lib/analytics';
import { cleanupOldAnalytics, rollupSettledMonth } from '@/services/analytics/retention';
import { rollupAnalyticsDays } from '@/services/analytics/rollups';
import {
  getCountryTimeline,
  getReferrerTimeline,
  getUserUsageStats,
} from '@/services/analytics/user-stats';
import { createSqliteD1 } from '../../utils/sqlite-d1';
import { recordBusyDay, recordTraffic } from './helpers';

vi.mock('@/services/analytics/storage', () => ({
  getStorageUsage: vi.fn().mockResolvedValue({ total_images: 3, total_bytes: 3000 }),
}));

const env = { ANALYTICS: {} } as unknown as Env;
const yesterday = getDateDaysAgo(1);
const today = getDateDaysAgo(0);

/* A few days of traffic for alice, plus some for bob to keep out of her stats */
function seedStats() {
  const analytics = createSqliteD1();
  const { db } = analytics;
  recordTraffic(db, {
    date: getDateDaysAgo(3),
    variant: '',
    country: 'GB',
    referrer: 'https://blog.example.com/a',
    requests: 2,
    bytes: 200,
  });
  recordTraffic(db, {
    date: getDateDaysAgo(2),
    variant: 'w800',
    format: 'webp',
    country: 'FR',
    referrer: 'https://blog.example.com/b',
    requests: 3,
    bytes: 300,
  });
  recordTraffic(db, {
    date: yesterday,
    variant: 'original',
    format: 'webp',
    country: 'GB',
    requests: 5,
    bytes: 500,
  });
  recordTraffic(db, { date: today, variant: 'w800', country: 'US', requests: 1, bytes: 100 });
  recordTraffic(db, { date: today, owner: 'bob', country: 'DE', requests: 9, bytes: 900 });
  return analytics;
}

describe('getUserUsageStats', () => {
  it('returns totals and breakdowns across rolled up and raw days', async () => {
    const { d1 } = seedStats();
    await rollupAnalyticsDays(d1, yesterday);

    const stats = await getUserUsageStats(env, {}, d1, 'alice', 7);

    expect(stats.requests.total_count).toBe(11);
    expect(stats.bandwidth.total_bytes).toBe(1100);
    expect(stats.requests.by_country).toEqual({ GB: 7, FR: 3, US: 1 });
    expect(stats.requests.by_format).toEqual({ original: 3, webp: 8 });
    expect(stats.requests.by_referrer).toEqual([
      { referrer: 'Direct', count: 6, bandwidth_bytes: 600 },
      { referrer: 'https://blog.example.com/b', count: 3, bandwidth_bytes: 300 },
      { referrer: 'https://blog.example.com/a', count: 2, bandwidth_bytes: 200 },
    ]);
    expect(stats.requests.by_variant_by_day).toEqual([
      { date: getDateDaysAgo(3), variant: 'original', count: 2 },
      { date: getDateDaysAgo(2), variant: 'w800', count: 3 },
      { date: yesterday, variant: 'original', count: 5 },
      { date: today, variant: 'w800', count: 1 },
    ]);
    expect(stats.bandwidth.by_format_by_day).toEqual([
      { date: getDateDaysAgo(3), format: 'original', bytes: 200 },
      { date: getDateDaysAgo(2), format: 'webp', bytes: 300 },
      { date: yesterday, format: 'webp', bytes: 500 },
      { date: today, format: 'original', bytes: 100 },
    ]);
  });

  it('returns the same breakdowns before and after the nightly rollup', async () => {
    const { d1 } = seedStats();
    const before = await getUserUsageStats(env, {}, d1, 'alice', 7);

    await rollupAnalyticsDays(d1, yesterday);
    const after = await getUserUsageStats(env, {}, d1, 'alice', 7);

    expect(after).toEqual(before);
  });

  it('only runs the totals query when no breakdowns are asked for', async () => {
    const { d1 } = seedStats();
    const prepare = vi.spyOn(d1, 'prepare');

    const stats = await getUserUsageStats(env, {}, d1, 'alice', 7, 0, false, new Set());

    expect(prepare).toHaveBeenCalledTimes(1);
    expect(stats.requests.total_count).toBe(11);
    expect(stats.requests.by_country).toEqual({});
    expect(stats.requests.by_referrer).toEqual([]);
  });

  it('only returns the breakdowns it is asked for', async () => {
    const { d1 } = seedStats();

    const stats = await getUserUsageStats(env, {}, d1, 'alice', 7, 0, false, new Set(['country']));

    expect(stats.requests.by_country).toEqual({ GB: 7, FR: 3, US: 1 });
    expect(stats.requests.by_variant_by_day).toEqual([]);
  });

  it('covers the previous period when given an offset', async () => {
    const { d1 } = seedStats();

    const stats = await getUserUsageStats(env, {}, d1, 'alice', 2, 2, false, new Set());

    expect(stats.period).toEqual({ start: getDateDaysAgo(3), end: getDateDaysAgo(2), days: 2 });
    expect(stats.requests.total_count).toBe(5);
  });
});

describe('timelines', () => {
  it('groups referrer URLs by domain across rolled up and raw days', async () => {
    const { d1 } = seedStats();
    await rollupAnalyticsDays(d1, yesterday);

    const timeline = await getReferrerTimeline(d1, 'alice', 7);

    expect(timeline.filter((row) => row.domain === 'blog.example.com')).toEqual([
      { date: getDateDaysAgo(3), domain: 'blog.example.com', requests: 2, bandwidth_bytes: 200 },
      { date: getDateDaysAgo(2), domain: 'blog.example.com', requests: 3, bandwidth_bytes: 300 },
    ]);
  });

  it('returns the top countries per day', async () => {
    const { d1 } = seedStats();
    await rollupAnalyticsDays(d1, yesterday);

    const timeline = await getCountryTimeline(d1, 'alice', 7, 0, 1);

    expect(timeline).toEqual([
      { date: getDateDaysAgo(3), country_code: 'GB', requests: 2, bandwidth_bytes: 200 },
      { date: yesterday, country_code: 'GB', requests: 5, bandwidth_bytes: 500 },
    ]);
  });

  it('returns just one country when asked, even outside the top N', async () => {
    const { d1 } = seedStats();
    await rollupAnalyticsDays(d1, yesterday);

    const timeline = await getCountryTimeline(d1, 'alice', 7, 0, 1, 'US');

    expect(timeline).toEqual([
      { date: today, country_code: 'US', requests: 1, bandwidth_bytes: 100 },
    ]);
    expect(await getCountryTimeline(d1, 'alice', 7, 0, 10, 'DE')).toEqual([]);
  });

  it('returns just one host when asked, with www and its other URLs merged in', async () => {
    const { db, d1 } = seedStats();
    recordTraffic(db, {
      date: today,
      referrer: 'https://www.blog.example.com/',
      requests: 4,
      bytes: 400,
    });
    await rollupAnalyticsDays(d1, yesterday);

    const timeline = await getReferrerTimeline(d1, 'alice', 7, 0, 1, 'blog.example.com');

    expect(timeline).toEqual([
      { date: getDateDaysAgo(3), domain: 'blog.example.com', requests: 2, bandwidth_bytes: 200 },
      { date: getDateDaysAgo(2), domain: 'blog.example.com', requests: 3, bandwidth_bytes: 300 },
      { date: today, domain: 'blog.example.com', requests: 4, bandwidth_bytes: 400 },
    ]);
  });

  it('compares a host against its previous period with an offset', async () => {
    const { d1 } = seedStats();

    const timeline = await getReferrerTimeline(d1, 'alice', 2, 2, 1, 'blog.example.com');

    expect(timeline.map((row) => row.requests)).toEqual([2, 3]);
  });
});

describe('getUserUsageStats in simple mode', () => {
  it('shows a month cleanup is partway through at its full monthly total', async () => {
    const { db, d1 } = createSqliteD1();
    const month = getDateDaysAgo(200).slice(0, 7);
    const [year, monthNumber] = month.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    recordTraffic(db, { date: `${month}-10`, requests: 400 });
    recordTraffic(db, { date: `${month}-20`, requests: 220 });
    recordBusyDay(db, `${month}-20`, ANALYTICS_CLEANUP_CHUNK_ROWS * ANALYTICS_CLEANUP_MAX_CHUNKS);
    await rollupSettledMonth(d1, today);
    // Gets through the 10th, then runs out of deletes partway through the 20th
    await cleanupOldAnalytics(d1, 90, today);

    const stats = await getUserUsageStats(env, {}, d1, 'alice', 9999, 0, true);

    const monthDays = stats.requests.by_day?.filter((day) => day.date.startsWith(month)) ?? [];
    expect(monthDays).toHaveLength(daysInMonth);
    expect(new Set(monthDays.map((day) => day.count))).toEqual(
      new Set([Math.round(620 / daysInMonth)])
    );
  });
});
