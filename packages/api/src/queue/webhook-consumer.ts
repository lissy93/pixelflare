/**
 * Pixelflare CDN - Webhook Queue Consumer
 *
 * Processes webhook delivery jobs from the queue with exponential backoff retry
 */

import type { Env, WebhookQueueMessage } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { logger } from '@/lib/logger';
import { getWebhook, deliverWebhook, WEBHOOK_CONFIG } from '@/services/webhooks';

/**
 * Queue message handler for webhook delivery
 */
export async function handleWebhookQueue(
  batch: MessageBatch<WebhookQueueMessage>,
  env: Env
): Promise<void> {
  logger.debug('Webhook queue handler invoked', { messageCount: batch.messages.length });

  const db = getDb(env.DB);

  for (const message of batch.messages) {
    try {
      await processWebhookDelivery(message.body, env, db);
      message.ack();
    } catch (error) {
      const retryCount = message.body.retry_count || 0;

      if (retryCount >= WEBHOOK_CONFIG.MAX_RETRIES) {
        logger.error('Webhook delivery failed after max retries', error, {
          messageId: message.id,
          webhookId: message.body.webhook_id,
          event: message.body.event_type,
          retries: retryCount,
        });
        message.ack(); // Give up after max retries
      } else {
        const delaySeconds =
          // eslint-disable-next-line security/detect-object-injection -- retryCount is a controlled number from message attempts
          WEBHOOK_CONFIG.RETRY_DELAYS[retryCount] ||
          WEBHOOK_CONFIG.RETRY_DELAYS[WEBHOOK_CONFIG.RETRY_DELAYS.length - 1];

        logger.warn('Webhook delivery failed, scheduling retry', {
          messageId: message.id,
          webhookId: message.body.webhook_id,
          event: message.body.event_type,
          retryCount: retryCount + 1,
          delaySeconds,
        });

        // Retry with updated retry count and delay
        message.retry({ delaySeconds });
      }
    }
  }
}

/**
 * Process a single webhook delivery job
 */
async function processWebhookDelivery(
  message: WebhookQueueMessage,
  _env: Env,
  db: ReturnType<typeof getDb>
): Promise<void> {
  const { webhook_id, owner, event_type, payload } = message;
  const attempt = (message.retry_count || 0) + 1;

  logger.debug('Processing webhook delivery', {
    webhookId: webhook_id,
    owner,
    event: event_type,
    attempt,
  });

  // Get webhook details with ownership verification (will throw if not found or not owned by user)
  const webhook = await getWebhook(db, webhook_id, owner);

  // Check if webhook is still enabled
  if (!webhook.enabled) {
    logger.warn('Skipping delivery for disabled webhook', {
      webhookId: webhook_id,
      event: event_type,
    });
    return;
  }

  // Deliver the webhook
  const result = await deliverWebhook(db, webhook, event_type, payload, attempt);

  // If delivery failed, throw to trigger retry
  if (!result.success) {
    throw new Error(`Webhook delivery failed: ${result.error || `HTTP ${result.status}`}`);
  }

  logger.debug('Webhook delivery completed successfully', {
    webhookId: webhook_id,
    event: event_type,
    status: result.status,
    durationMs: result.duration_ms,
  });
}
