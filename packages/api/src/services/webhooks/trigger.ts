/**
 * Webhook Service - Event Triggering
 * Non-blocking webhook event enqueueing
 */

import type { Env, WebhookEvent, WebhookQueueMessage } from '@pixflare/shared/types';
import { now } from '@pixflare/shared/utils';
import { getWebhooksForEvent, updateLastTriggered } from './queries';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

const logger = createLogger({ service: 'webhooks' });

/**
 * Trigger webhooks for an event (non-blocking)
 * Enqueues webhook delivery jobs to the queue
 *
 * This function should NEVER throw - it catches all errors internally
 * and logs them to prevent impacting the core application flow.
 */
export async function triggerWebhooks(
  db: Database,
  env: Env,
  owner: string,
  event: WebhookEvent,
  payload: Record<string, unknown>
): Promise<void> {
  try {
    // Check if webhook queue is available
    if (!env.WEBHOOK_QUEUE) {
      logger.debug('WEBHOOK_QUEUE not configured, skipping webhook delivery');
      return;
    }

    // Get all enabled webhooks for this owner that listen to this event
    const webhooks = await getWebhooksForEvent(db, owner, event);

    if (webhooks.length === 0) {
      logger.debug('No webhooks configured for event', { owner, event });
      return;
    }

    logger.debug('Triggering webhooks for event', {
      owner,
      event,
      webhookCount: webhooks.length,
    });

    // Enqueue webhook delivery jobs
    const messages: WebhookQueueMessage[] = webhooks.map((webhook) => ({
      webhook_id: webhook.id,
      owner, // Include owner for security verification in queue consumer
      event_type: event,
      payload,
      retry_count: 0,
      triggered_at: now(),
    }));

    logger.debug('Prepared webhook messages for queue', {
      owner,
      event,
      messageCount: messages.length,
      webhookIds: messages.map((m) => m.webhook_id),
    });

    // Send to queue
    const batch = messages.map((msg) => ({ body: msg }));
    await env.WEBHOOK_QUEUE.sendBatch(batch);

    logger.debug('Messages sent to queue successfully', {
      owner,
      event,
      count: messages.length,
    });

    // Update last_triggered_at for all webhooks
    await Promise.all(webhooks.map((webhook) => updateLastTriggered(db, webhook.id)));

    logger.debug('Webhook last_triggered_at updated in database', {
      owner,
      event,
      count: webhooks.length,
    });

    logger.debug('Webhook delivery jobs enqueued successfully', {
      owner,
      event,
      count: webhooks.length,
    });
  } catch (error) {
    // Never throw - log and continue
    // Webhook failures should not impact core functionality
    logger.error('Failed to trigger webhooks', error, {
      owner,
      event,
      errorMessage: error instanceof Error ? error.message : String(error),
      errorStack: error instanceof Error ? error.stack : undefined,
    });
  }
}
