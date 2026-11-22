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
export function sanitizeReferrer(referrer: string | null | undefined): string {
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

/* Whether each image request is also written straight to D1, on unless turned off */
export function isRealtimeAnalyticsEnabled(env: Env): boolean {
  return env.ANALYTICS_REALTIME_ENABLED !== 'false';
}

export interface AnalyticsEngineCredentials {
  accountId: string;
  apiToken: string;
}

/* Credentials to read traffic back from Analytics Engine, or null if it can't be imported */
export function getAnalyticsImportCredentials(env: Env): AnalyticsEngineCredentials | null {
  const { CLOUDFLARE_ACCOUNT_ID: accountId, CLOUDFLARE_API_TOKEN: apiToken } = env;
  const recorded = isAnalyticsEnabled(env) && env.ANALYTICS_BATCH_ENABLED !== 'false';
  return recorded && accountId && apiToken ? { accountId, apiToken } : null;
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
    const realtimeEnabled = isRealtimeAnalyticsEnabled(env);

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

      /* Bump per-image and per-user counts together in one atomic write */
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO analytics_daily (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
           ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
           DO UPDATE SET requests = requests + 1, bandwidth_bytes = bandwidth_bytes + ?`
        ).bind(
          data.owner,
          date,
          data.imageId,
          data.variant,
          normalizedFormat,
          country,
          sanitizedReferrer,
          data.bytesTransferred,
          data.bytesTransferred
        ),
        env.DB.prepare(
          `INSERT INTO analytics_daily (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes)
           VALUES (?, ?, '', '', '', '', '', 1, ?)
           ON CONFLICT (owner, date, image_id, variant, requested_format, country, referrer)
           DO UPDATE SET requests = requests + 1, bandwidth_bytes = bandwidth_bytes + ?`
        ).bind(data.owner, date, data.bytesTransferred, data.bytesTransferred),
      ]);
    }
  } catch (error) {
    logger.error('Analytics write failed', error, { owner: data.owner, imageId: data.imageId });
  }
}

/* Get current UTC date in YYYY-MM-DD format */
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

/* Shift a YYYY-MM-DD date by a number of days (UTC) */
export function addDaysToDate(date: string, days: number): string {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().split('T')[0];
}
