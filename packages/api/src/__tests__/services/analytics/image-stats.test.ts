/**
 * Tests for per-image analytics, like the request flows behind the stats dashboard
 */

import { describe, it, expect } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { getDateDaysAgo } from '@/lib/analytics';
import {
  getImageFlows,
  getImageStats,
  getImageStatsSummaryBatch,
} from '@/services/analytics/image-stats';
import { rollupAnalyticsDays } from '@/services/analytics/rollups';
import { createSqliteD1 } from '../../utils/sqlite-d1';
import { insertImage, recordTraffic } from './helpers';

const env = { ANALYTICS: {} } as unknown as Env;

/* Two images with traffic either side of the rolled up run, plus one that's since been deleted */
async function seedFlows() {
  const sqlite = createSqliteD1();
  const { db, d1 } = sqlite;
  insertImage(db, 'img1');
  insertImage(db, 'img2');
  recordTraffic(db, { date: getDateDaysAgo(3), imageId: 'img1', variant: 'w800', requests: 4 });
  recordTraffic(db, { date: getDateDaysAgo(3), imageId: 'img2', variant: 'w256', requests: 1 });
  recordTraffic(db, { date: getDateDaysAgo(3), imageId: 'gone', requests: 50 });
  recordTraffic(db, { date: getDateDaysAgo(1), imageId: 'img1', variant: 'w800', requests: 2 });
  await rollupAnalyticsDays(d1, getDateDaysAgo(1));
  recordTraffic(db, { date: getDateDaysAgo(0), imageId: 'img2', variant: 'w256', requests: 3 });
  return sqlite;
}

describe('getImageFlows', () => {
  it('returns the busiest images and variants, across rolled up and recent days', async () => {
    const { d1 } = await seedFlows();

    const flows = await getImageFlows(env, d1, 'alice', 7);

    const flow = { owner: 'alice', album_slug: 'holidays' };
    expect(flows).toEqual([
      { ...flow, filename: 'img1.jpg', image_id: 'img1', variant: 'w800', requests: 6 },
      { ...flow, filename: 'img2.jpg', image_id: 'img2', variant: 'w256', requests: 4 },
    ]);
  });

  it("doesn't let deleted images use up the limit", async () => {
    const { d1 } = await seedFlows();

    const flows = await getImageFlows(env, d1, 'alice', 7, 0, 1);

    expect(flows.map((row) => row.image_id)).toEqual(['img1']);
  });
});

describe('getImageStatsSummaryBatch', () => {
  it('totals a full page of images across rolled up and recent days', async () => {
    const { d1, watchScans } = await seedFlows();
    const quiet = Array.from({ length: 98 }, (_, i) => `quiet${i}`);
    const scans = watchScans();

    const stats = await getImageStatsSummaryBatch(env, d1, 'alice', ['img1', 'img2', ...quiet], 7);

    const totals = stats.map((s) => [s.image_id, s.requests.total_count, s.bandwidth.total_bytes]);
    expect(totals).toHaveLength(100);
    expect(totals.slice(0, 3)).toEqual([
      ['img1', 6, 200],
      ['img2', 4, 200],
      ['quiet0', 0, 0],
    ]);
    expect(scans()).toEqual([]);
  });
});

describe('getImageStats', () => {
  it("reads just the image's own rows through its index", async () => {
    const { db, d1, watchScans } = createSqliteD1();
    recordTraffic(db, { date: getDateDaysAgo(1), imageId: 'img1', country: 'FR', requests: 2 });
    recordTraffic(db, { date: getDateDaysAgo(1), imageId: 'img2', requests: 5 });
    const scans = watchScans();

    const stats = await getImageStats(env, null, d1, 'img1', 7);

    expect(stats.requests.total_count).toBe(2);
    expect(stats.requests.by_country).toEqual({ FR: 2 });
    expect(scans()).toEqual([]);
  });
});
