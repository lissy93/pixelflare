/**
 * Tests for per-image analytics, like the request flows behind the stats dashboard
 */

import { describe, it, expect } from 'vitest';
import type { Env } from '@pixflare/shared/types';
import { getDateDaysAgo } from '@/lib/analytics';
import { getImageFlows } from '@/services/analytics/image-stats';
import { rollupAnalyticsDays } from '@/services/analytics/rollups';
import { createSqliteD1 } from '../../utils/sqlite-d1';
import { insertImage, recordTraffic } from './helpers';

const env = { ANALYTICS: {} } as unknown as Env;

/* Two images with traffic either side of the rolled up run, plus one that's since been deleted */
async function seedFlows() {
  const { db, d1 } = createSqliteD1();
  insertImage(db, 'img1');
  insertImage(db, 'img2');
  recordTraffic(db, { date: getDateDaysAgo(3), imageId: 'img1', variant: 'w800', requests: 4 });
  recordTraffic(db, { date: getDateDaysAgo(3), imageId: 'img2', variant: 'w256', requests: 1 });
  recordTraffic(db, { date: getDateDaysAgo(3), imageId: 'gone', requests: 50 });
  recordTraffic(db, { date: getDateDaysAgo(1), imageId: 'img1', variant: 'w800', requests: 2 });
  await rollupAnalyticsDays(d1, getDateDaysAgo(1));
  recordTraffic(db, { date: getDateDaysAgo(0), imageId: 'img2', variant: 'w256', requests: 3 });
  return d1;
}

describe('getImageFlows', () => {
  it('returns the busiest images and variants, across rolled up and recent days', async () => {
    const d1 = await seedFlows();

    const flows = await getImageFlows(env, d1, 'alice', 7);

    const flow = { owner: 'alice', album_slug: 'holidays' };
    expect(flows).toEqual([
      { ...flow, filename: 'img1.jpg', image_id: 'img1', variant: 'w800', requests: 6 },
      { ...flow, filename: 'img2.jpg', image_id: 'img2', variant: 'w256', requests: 4 },
    ]);
  });

  it("doesn't let deleted images use up the limit", async () => {
    const d1 = await seedFlows();

    const flows = await getImageFlows(env, d1, 'alice', 7, 0, 1);

    expect(flows.map((row) => row.image_id)).toEqual(['img1']);
  });
});
