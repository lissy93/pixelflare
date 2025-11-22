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

/**
 * Scheduled handler for daily analytics aggregation
 */
export async function handleScheduledAggregation(
  env: Env
): Promise<{ date: string; rowsAggregated: number; rowsInserted: number }> {
  console.log('[Analytics Aggregation] Starting daily aggregation job');

  const drizzleDb = getDb(env.DB);

  // Aggregate yesterday's data (use previous day since we run at 2 AM)
  const yesterday = getDateDaysAgo(1);

  try {
    const result = await aggregateDailyToD1(env, drizzleDb, env.DB, yesterday);
    console.log(
      `[Analytics Aggregation] Successfully aggregated data for ${yesterday}: ${result.rowsAggregated} rows, ${result.rowsInserted} inserted`
    );
    return { date: yesterday, ...result };
  } catch (error) {
    console.error('[Analytics Aggregation] Failed to aggregate data', error);
    throw error;
  }
}
