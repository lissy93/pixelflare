/**
 * Cloudflare Analytics Engine GraphQL Client
 *
 * Queries Analytics Engine data using Cloudflare's GraphQL API
 * https://developers.cloudflare.com/analytics/graphql-api/
 */

import { ANALYTICS_DATASET, ANALYTICS_REFERRER_MAX_LENGTH } from '@pixflare/config';
import { logger } from './logger';

/**
 * Sanitize referrer URL from Analytics Engine data
 * Defensive sanitization in case data contains unexpected values
 */
function sanitizeReferrerFromAE(referrer: string | null | undefined): string {
  if (!referrer || referrer.trim() === '') {
    return 'Direct';
  }

  let sanitized = referrer.trim();

  // Truncate if too long
  if (sanitized.length > ANALYTICS_REFERRER_MAX_LENGTH) {
    sanitized = sanitized.substring(0, ANALYTICS_REFERRER_MAX_LENGTH);
  }

  // Remove control characters
  // eslint-disable-next-line no-control-regex -- Intentionally removing control chars for security
  sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '');

  return sanitized || 'Direct';
}

interface AnalyticsRow {
  owner: string;
  imageId: string;
  variant: string;
  requestedFormat: string;
  country: string;
  referrer: string;
  bandwidthBytes: number;
  requests: number;
}

/**
 * Query Analytics Engine for aggregated data within a date range
 *
 * @param accountId Cloudflare account ID
 * @param apiToken Cloudflare API token with Analytics:Read permission
 * @param startDate Start date (YYYY-MM-DD)
 * @param endDate End date (YYYY-MM-DD)
 * @returns Aggregated analytics data grouped by owner, imageId, variant, requestedFormat, country
 */
export async function queryAnalyticsEngine(
  accountId: string,
  apiToken: string,
  startDate: string,
  endDate: string
): Promise<AnalyticsRow[]> {
  const dataset = ANALYTICS_DATASET;

  // GraphQL query for Analytics Engine
  const query = `
    query GetAnalytics($accountTag: string!, $dataset: string!, $start: string!, $end: string!) {
      viewer {
        accounts(filter: { accountTag: $accountTag }) {
          analyticsEngineDatasets(filter: { name: $dataset }) {
            name
            data: aggregate(
              limit: 10000
              filter: {
                datetime_geq: $start
                datetime_lt: $end
              }
            ) {
              owner: blob1
              imageId: blob2
              variant: blob3
              requestedFormat: blob7
              country: blob5
              referrer: blob6
              bandwidthBytes: sum_double1
              requests: sum_double2
            }
          }
        }
      }
    }
  `;

  const variables = {
    accountTag: accountId,
    dataset,
    start: `${startDate}T00:00:00Z`,
    end: `${endDate}T23:59:59Z`,
  };

  try {
    const response = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`GraphQL API error: ${response.status} ${errorText}`);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- GraphQL response is dynamic
    const result: any = await response.json();

    if (result.errors) {
      throw new Error(`GraphQL query errors: ${JSON.stringify(result.errors)}`);
    }

    // Extract data from nested GraphQL response
    const datasets = result.data?.viewer?.accounts?.[0]?.analyticsEngineDatasets;

    if (!datasets || datasets.length === 0) {
      logger.warn('No Analytics Engine dataset found', { dataset, accountId });
      return [];
    }

    const data = datasets[0]?.data || [];

    // Map to typed rows with sanitization
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- GraphQL row structure is dynamic
    return data.map((row: any) => ({
      owner: row.owner || '',
      imageId: row.imageId || '',
      variant: row.variant || '',
      requestedFormat: row.requestedFormat || '',
      country: row.country || 'XX',
      referrer: sanitizeReferrerFromAE(row.referrer),
      bandwidthBytes: Math.round(row.bandwidthBytes || 0),
      requests: Math.round(row.requests || 0),
    }));
  } catch (error) {
    logger.error('Failed to query Analytics Engine', error, { dataset, startDate, endDate });
    throw error;
  }
}

/**
 * Check if Analytics Engine API credentials are configured
 */
export function hasAnalyticsCredentials(
  accountId: string | undefined,
  apiToken: string | undefined
): boolean {
  return Boolean(accountId && apiToken);
}
