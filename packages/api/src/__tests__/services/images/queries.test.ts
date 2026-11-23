/**
 * Tests for listing images, run against the real schema in SQLite
 */

import { describe, it, expect } from 'vitest';
import { getDateDaysAgo } from '@/lib/analytics';
import type { Database } from '@/lib/db';
import { rollupAnalyticsDays } from '@/services/analytics/rollups';
import { listImages } from '@/services/images/queries';
import { createSqliteD1 } from '../../utils/sqlite-d1';
import { insertImage, recordTraffic } from '../analytics/helpers';

describe('listImages sorted by requests', () => {
  it('puts the most requested first, counting rolled up and recent days', async () => {
    const { db, d1 } = createSqliteD1();
    for (const id of ['img1', 'img2', 'img3']) {
      insertImage(db, id);
    }
    recordTraffic(db, { date: getDateDaysAgo(1), imageId: 'img1', requests: 2 });
    recordTraffic(db, { date: getDateDaysAgo(1), imageId: 'img2', requests: 5 });
    await rollupAnalyticsDays(d1, getDateDaysAgo(1));
    recordTraffic(db, { date: getDateDaysAgo(0), imageId: 'img1', requests: 4 });
    recordTraffic(db, { date: getDateDaysAgo(0), imageId: 'img3', requests: 3 });

    const page = await listImages(
      {} as Database,
      'alice',
      { sort: 'requests', include_metadata: false },
      'cdn.example.com',
      d1
    );

    expect(page.data.map((image) => image.id)).toEqual(['img1', 'img2', 'img3']);
  });
});
