/**
 * Scheduled Webhook Cleanup
 * Periodically removes old webhook delivery records to prevent database bloat
 */

import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { cleanupOldDeliveries } from '@/services/webhooks/cleanup';

export async function handleScheduledWebhookCleanup(env: Env): Promise<{ deletedCount: number }> {
  const db = getDb(env.DB);
  const deletedCount = await cleanupOldDeliveries(db);

  return { deletedCount };
}
