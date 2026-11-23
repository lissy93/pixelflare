/**
 * Analytics Engine SQL API client
 * Reads image traffic back out of Analytics Engine, grouped like analytics_daily rows
 * https://developers.cloudflare.com/analytics/analytics-engine/sql-api/
 */

import {
  ANALYTICS_DATASET,
  ANALYTICS_IMPORT_PAGE_SIZE,
  ANALYTICS_UNKNOWN_COUNTRY,
} from '@pixflare/config';
import { sanitizeReferrer, type AnalyticsEngineCredentials } from './analytics';

export interface TrafficRow {
  owner: string;
  imageId: string;
  variant: string;
  requestedFormat: string;
  country: string;
  referrer: string;
  requests: number;
  bandwidthBytes: number;
}

/* Column names as they come back from the query below */
interface TrafficQueryRow {
  owner: string;
  image_id: string;
  variant: string;
  requested_format: string;
  country: string;
  referrer: string;
  requests: string | number;
  bandwidth_bytes: string | number;
}

/* Analytics Engine wants plain 'YYYY-MM-DD HH:MM:SS' datetimes */
const toSqlDateTime = (date: Date) => date.toISOString().slice(0, 19).replace('T', ' ');

/* One page of traffic, grouped and ordered so paging through it is stable */
function trafficQuery(from: Date, to: Date, offset: number): string {
  // _sample_interval weights each stored point, as Analytics Engine samples busy datasets
  return `
    SELECT
      blob1 AS owner, blob2 AS image_id, blob3 AS variant, blob7 AS requested_format,
      blob5 AS country, blob6 AS referrer,
      SUM(_sample_interval) AS requests,
      SUM(_sample_interval * double1) AS bandwidth_bytes
    FROM ${ANALYTICS_DATASET}
    WHERE timestamp >= toDateTime('${toSqlDateTime(from)}')
      AND timestamp < toDateTime('${toSqlDateTime(to)}')
      AND blob1 != '' AND blob2 != ''
    GROUP BY owner, image_id, variant, requested_format, country, referrer
    ORDER BY owner, image_id, variant, requested_format, country, referrer
    LIMIT ${ANALYTICS_IMPORT_PAGE_SIZE} OFFSET ${offset}
    FORMAT JSON`;
}

async function runQuery({ accountId, apiToken }: AnalyticsEngineCredentials, sql: string) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/analytics_engine/sql`,
    { method: 'POST', headers: { Authorization: `Bearer ${apiToken}` }, body: sql }
  );
  if (!response.ok) {
    throw new Error(`Analytics Engine query failed: ${response.status} ${await response.text()}`);
  }
  const { data } = await response.json<{ data: TrafficQueryRow[] }>();
  return data;
}

/* Every image request between from (included) and to (not), weighted for sampling */
export async function queryTraffic(
  credentials: AnalyticsEngineCredentials,
  from: Date,
  to: Date
): Promise<TrafficRow[]> {
  const rows: TrafficRow[] = [];
  for (let offset = 0; ; offset += ANALYTICS_IMPORT_PAGE_SIZE) {
    const page = await runQuery(credentials, trafficQuery(from, to, offset));
    for (const row of page) {
      rows.push({
        owner: row.owner,
        imageId: row.image_id,
        variant: row.variant,
        requestedFormat: row.requested_format,
        country: row.country || ANALYTICS_UNKNOWN_COUNTRY,
        referrer: sanitizeReferrer(row.referrer),
        requests: Math.round(Number(row.requests)),
        bandwidthBytes: Math.round(Number(row.bandwidth_bytes)),
      });
    }
    if (page.length < ANALYTICS_IMPORT_PAGE_SIZE) return rows;
  }
}
