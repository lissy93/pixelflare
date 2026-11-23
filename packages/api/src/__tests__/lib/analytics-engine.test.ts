/**
 * Tests for reading traffic back out of Analytics Engine
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { ANALYTICS_IMPORT_PAGE_SIZE } from '@pixflare/config';
import { queryTraffic } from '@/lib/analytics-engine';

const credentials = { accountId: 'acc', apiToken: 'token' };
const from = new Date('2026-11-21T00:00:00Z');
const to = new Date('2026-11-22T00:00:00Z');

const row = (imageId: string) => ({
  owner: 'alice',
  image_id: imageId,
  variant: 'w800',
  requested_format: 'webp',
  country: 'GB',
  referrer: 'https://example.com/',
  requests: '1',
  bandwidth_bytes: 100,
});

/* Stub the SQL API with one response per page */
function mockPages(...pages: unknown[][]) {
  const fetchMock = vi.fn();
  for (const data of pages) {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data })));
  }
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('queryTraffic', () => {
  it('weights counts for sampling and tidies values like the realtime writer', async () => {
    const fetchMock = mockPages([
      { ...row('img1'), country: '', referrer: '', requests: '3', bandwidth_bytes: 300.6 },
    ]);

    const rows = await queryTraffic(credentials, from, to);

    expect(rows).toEqual([
      {
        owner: 'alice',
        imageId: 'img1',
        variant: 'w800',
        requestedFormat: 'webp',
        country: 'XX',
        referrer: 'Direct',
        requests: 3,
        bandwidthBytes: 301,
      },
    ]);
    const sql = fetchMock.mock.calls[0][1].body as string;
    expect(sql).toContain('SUM(_sample_interval)');
    expect(sql).toContain("timestamp >= toDateTime('2026-11-21 00:00:00')");
  });

  it('pages through results bigger than one page', async () => {
    const fullPage = Array.from({ length: ANALYTICS_IMPORT_PAGE_SIZE }, (_, i) => row(`img${i}`));
    const fetchMock = mockPages(fullPage, [row('last')]);

    const rows = await queryTraffic(credentials, from, to);

    expect(rows).toHaveLength(ANALYTICS_IMPORT_PAGE_SIZE + 1);
    expect(fetchMock.mock.calls[1][1].body).toContain(`OFFSET ${ANALYTICS_IMPORT_PAGE_SIZE}`);
  });

  it('throws with the API error when a query fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('bad token', { status: 403 })));

    await expect(queryTraffic(credentials, from, to)).rejects.toThrow('403 bad token');
  });
});
