/**
 * Analytics Library - Cloudflare Analytics Engine Integration
 */

import { ANALYTICS_UNKNOWN_COUNTRY, ANALYTICS_REFERRER_MAX_LENGTH } from '@pixflare/config';
import { normalizeImageFormat } from '@pixflare/config/image-formats';
import type { Env } from '@pixflare/shared/types';
import { logger } from './logger';

const UNKNOWN_COUNTRY = ANALYTICS_UNKNOWN_COUNTRY;
const MAX_REFERRER_LENGTH = ANALYTICS_REFERRER_MAX_LENGTH;

/**
 * Sanitize and truncate referrer URL to prevent DoS and database bloat
 * Removes potentially dangerous characters and limits length
 */
function sanitizeReferrer(referrer: string | null): string {
  if (!referrer || referrer.trim() === '') {
    return 'Direct';
  }

  // Trim whitespace
  let sanitized = referrer.trim();

  // Truncate to max length to prevent database bloat and potential DoS
  if (sanitized.length > MAX_REFERRER_LENGTH) {
    sanitized = sanitized.substring(0, MAX_REFERRER_LENGTH);
  }

  // Remove any null bytes or control characters that could cause issues
  // eslint-disable-next-line no-control-regex -- Intentionally removing control chars for security
  sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '');

  return sanitized || 'Direct';
}

/**
 * Normalize requested format for analytics storage
 * Returns empty string for no conversion (sentinel value), otherwise normalized format name
 */
function normalizeRequestedFormat(format: string | null | undefined): string {
  if (!format) {
    return '';
  }

  const normalized = normalizeImageFormat(format);
  return normalized || '';
}

/**
 * Check if Analytics Engine is enabled and available
 */
export function isAnalyticsEnabled(env: Env): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- ANALYTICS binding is optional
  return (env as any).ANALYTICS !== undefined;
}

/**
 * Write a data point to Analytics Engine and D1 (real-time aggregation)
 * Safely handles missing binding (no-op if analytics disabled)
 *
 * Data schema:
 * - blob1: owner (user identifier)
 * - blob2: image_id (specific image)
 * - blob3: variant (w1024, thumb, original, etc.)
 * - blob4: status_code (200, 404, 403, etc.)
 * - blob5: country (ISO country code from CF-IPCountry)
 * - blob6: referrer (full referrer URL or 'Direct' if missing)
 * - blob7: requested_format (webp, avif, jpeg, or empty string for no conversion)
 * - double1: bytes_transferred (response size)
 * - double2: request_count (always 1 for counting)
 * - index1: request_id (for sampling/deduplication)
 */
export async function writeDataPoint(
  env: Env,
  data: {
    owner: string;
    imageId: string;
    variant: string;
    statusCode: number;
    country: string | null;
    referrer: string | null;
    bytesTransferred: number;
    requestId: string;
    requestedFormat?: string | null;
  }
): Promise<void> {
  if (!isAnalyticsEnabled(env)) {
    return;
  }

  try {
    // Read configuration from environment variables with defaults
    const batchEnabled = env.ANALYTICS_BATCH_ENABLED !== 'false';
    const realtimeEnabled = env.ANALYTICS_REALTIME_ENABLED !== 'false';

    // Sanitize and normalize data for storage
    const sanitizedReferrer = sanitizeReferrer(data.referrer);
    const normalizedFormat = normalizeRequestedFormat(data.requestedFormat);

    // Always write to Analytics Engine (required for batch aggregation)
    if (batchEnabled) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- ANALYTICS binding is optional
      (env as any).ANALYTICS.writeDataPoint({
        blobs: [
          data.owner,
          data.imageId,
          data.variant,
          String(data.statusCode),
          data.country || UNKNOWN_COUNTRY,
          sanitizedReferrer,
          normalizedFormat,
        ],
        doubles: [data.bytesTransferred, 1],
        indexes: [data.requestId],
      });
    }

    // Optionally write to D1 in real-time for immediate dashboard availability
    if (realtimeEnabled) {
      const date = getCurrentDateUTC();
      const country = data.country || UNKNOWN_COUNTRY;

      // Update per-image stats
      await env.DB.prepare(
        `INSERT INTO analytics_daily (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
         ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
         DO UPDATE SET requests = requests + 1, bandwidth_bytes = bandwidth_bytes + ?`
      )
        .bind(
          data.owner,
          date,
          data.imageId,
          data.variant,
          normalizedFormat,
          country,
          sanitizedReferrer,
          data.bytesTransferred,
          data.bytesTransferred
        )
        .run();

      // Update user totals (empty strings as aggregate sentinels)
      await env.DB.prepare(
        `INSERT INTO analytics_daily (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes)
         VALUES (?, ?, '', '', '', '', '', 1, ?)
         ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
         DO UPDATE SET requests = requests + 1, bandwidth_bytes = bandwidth_bytes + ?`
      )
        .bind(data.owner, date, data.bytesTransferred, data.bytesTransferred)
        .run();
    }
  } catch (error) {
    logger.error('Analytics write failed', error, { owner: data.owner, imageId: data.imageId });
  }
}

/**
 * Query Analytics Engine using SQL
 * Returns empty array if analytics disabled
 */
export function queryAnalytics<T = unknown>(env: Env, _sql: string): Promise<T[]> {
  if (!isAnalyticsEnabled(env)) {
    return Promise.resolve([]);
  }

  try {
    // Note: Analytics Engine SQL API is accessed via fetch to analytics endpoint
    // This would typically be:
    // const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/analytics_engine/sql`, {
    //   method: 'POST',
    //   headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'text/plain' },
    //   body: _sql
    // });
    //
    // However, from within a Worker, we can't easily query our own Analytics Engine
    // So we'll rely on the scheduled worker to aggregate data to D1
    // and query D1 for dashboard data instead

    logger.warn('Direct Analytics Engine queries not implemented from Worker context');
    return Promise.resolve([]);
  } catch (error) {
    logger.error('Analytics query failed', error);
    return Promise.resolve([]);
  }
}

/**
 * Get current date in YYYY-MM-DD format (UTC)
 */
export function getCurrentDateUTC(): string {
  const now = new Date();
  return now.toISOString().split('T')[0];
}

/**
 * Get date N days ago in YYYY-MM-DD format (UTC)
 */
export function getDateDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().split('T')[0];
}

/**
 * Parse variant from URL path
 * Examples:
 *   /user/album/image.jpg -> 'original'
 *   /user/album/image.jpg/w1024 -> 'w1024'
 */
export function parseVariantFromPath(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  const lastPart = parts[parts.length - 1];

  // Check if last part is a known variant format
  if (lastPart && (lastPart.startsWith('w') || lastPart === 'thumb' || lastPart === 'og-image')) {
    return lastPart;
  }

  return 'original';
}
