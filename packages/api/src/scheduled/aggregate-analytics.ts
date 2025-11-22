/**
 * Scheduled Analytics Aggregation Job
 *
 * Runs daily at 2 AM UTC to aggregate Analytics Engine data to D1.
 * This provides long-term storage (90+ days) and efficient querying for dashboards.
 *
 * Cron schedule: "0 2 * * *" (every day at 2 AM UTC)
 */

import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { aggregateDailyToD1 } from '@/services/analytics';
import { getDateDaysAgo } from '@/lib/analytics';
import { logger } from '@/lib/logger';

/**
 * Scheduled handler for daily analytics aggregation
 */
export async function handleScheduledAggregation(
  env: Env
): Promise<{ date: string; rowsAggregated: number; rowsInserted: number }> {
  logger.info('Starting daily analytics aggregation job');

  const drizzleDb = getDb(env.DB);

  // Aggregate yesterday's data (use previous day since we run at 2 AM)
  const yesterday = getDateDaysAgo(1);

  try {
    const result = await aggregateDailyToD1(env, drizzleDb, env.DB, yesterday);
    logger.info('Successfully aggregated analytics data', {
      date: yesterday,
      rowsAggregated: result.rowsAggregated,
      rowsInserted: result.rowsInserted,
    });
    return { date: yesterday, ...result };
  } catch (error) {
    logger.error('Failed to aggregate analytics data', error, { date: yesterday });
    throw error;
  }
}
