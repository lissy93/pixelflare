/**
 * Global Stats Service
 *
 * Functions for fetching platform-wide statistics with KV caching
 */

import type { Env } from '@pixflare/shared/types';
import { logger } from '@/lib/logger';

const STATS_CACHE_KEY = 'global:stats:v1';
const STATS_CACHE_TTL = 3600; // 1 hour in seconds

export interface GlobalStats {
  total_images: number;
  total_users: number;
  total_requests: number;
  total_bandwidth_bytes: number;
  cached_at: string;
  cache_ttl_seconds: number;
}

/**
 * Get global platform statistics from database
 * Queries images, users, and aggregated analytics data
 */
async function fetchGlobalStatsFromDb(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: any
): Promise<Omit<GlobalStats, 'cached_at' | 'cache_ttl_seconds'>> {
  logger.info('Fetching global stats from database');

  // Query 1: Total uploaded, non-deleted images
  const imagesResult = await db
    .prepare('SELECT COUNT(*) as count FROM images WHERE uploaded = 1 AND deleted_at IS NULL')
    .first();
  const totalImages = Number(imagesResult?.count) || 0;

  // Query 2: Total registered users
  const usersResult = await db.prepare('SELECT COUNT(*) as count FROM users').first();
  const totalUsers = Number(usersResult?.count) || 0;

  // Query 3a: Sum from analytics_monthly (all aggregated months)
  // This table contains data that's been rolled up from analytics_daily
  const monthlyResult = await db
    .prepare(
      'SELECT SUM(requests) as requests, SUM(bandwidth_bytes) as bandwidth FROM analytics_monthly'
    )
    .first();
  const monthlyRequests = Number(monthlyResult?.requests) || 0;
  const monthlyBandwidth = Number(monthlyResult?.bandwidth) || 0;

  // Query 3b: Sum from analytics_daily, excluding months already in analytics_monthly
  // This prevents double-counting while handling both scenarios:
  // - Before first rollup: analytics_monthly is empty, so we sum all of analytics_daily
  // - After rollups: we sum only months not yet rolled up (typically current month)
  // Using SUBSTR(date, 1, 7) to extract YYYY-MM from YYYY-MM-DD
  const dailyResult = await db
    .prepare(
      `SELECT SUM(requests) as requests, SUM(bandwidth_bytes) as bandwidth
       FROM analytics_daily
       WHERE SUBSTR(date, 1, 7) NOT IN (
         SELECT year_month FROM analytics_monthly
       )
       AND image_id = ''
       AND variant = ''
       AND requested_format = ''
       AND country = ''
       AND referrer = ''`
    )
    .first();
  const dailyRequests = Number(dailyResult?.requests) || 0;
  const dailyBandwidth = Number(dailyResult?.bandwidth) || 0;

  // Combine monthly (aggregated) + daily (not yet aggregated) for all-time totals
  // No double-counting because daily excludes months in analytics_monthly
  const totalRequests = monthlyRequests + dailyRequests;
  const totalBandwidth = monthlyBandwidth + dailyBandwidth;

  logger.info('Global stats fetched', {
    totalImages,
    totalUsers,
    totalRequests,
    totalBandwidth,
    monthlyRequests,
    dailyRequests,
  });

  return {
    total_images: totalImages,
    total_users: totalUsers,
    total_requests: totalRequests,
    total_bandwidth_bytes: totalBandwidth,
  };
}

/**
 * Get global statistics with KV caching
 * Cache is stored for 1 hour to minimize database load
 */
export async function getGlobalStats(env: Env): Promise<GlobalStats> {
  const cache = env.KV_CACHE;
  const db = env.DB;

  // Try to get from cache first
  try {
    const cached = await cache.get(STATS_CACHE_KEY, 'json');
    if (cached) {
      logger.info('Global stats served from cache');
      return cached as GlobalStats;
    }
  } catch (error) {
    logger.warn('Failed to read stats from cache (non-fatal)', { error });
  }

  // Cache miss - fetch from database
  const stats = await fetchGlobalStatsFromDb(db);

  // Build response with cache metadata
  const response: GlobalStats = {
    ...stats,
    cached_at: new Date().toISOString(),
    cache_ttl_seconds: STATS_CACHE_TTL,
  };

  // Store in cache (fire-and-forget)
  try {
    await cache.put(STATS_CACHE_KEY, JSON.stringify(response), {
      expirationTtl: STATS_CACHE_TTL,
    });
    logger.info('Global stats cached', { ttl: STATS_CACHE_TTL });
  } catch (error) {
    logger.warn('Failed to cache stats (non-fatal)', { error });
  }

  return response;
}
