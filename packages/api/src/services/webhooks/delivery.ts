/**
 * Webhook Service - HTTP Delivery
 * Send webhook HTTP POST requests with retry logic
 */

import type { WebhookEvent } from '@pixflare/shared/types';
import { now } from '@pixflare/shared/utils';
import {
  incrementFailureCount,
  resetFailureCount,
  disableWebhook,
  logDelivery,
} from './queries';
import { signPayload } from './signing';
import type { WebhookWithEvents, DeliveryResult } from './types';
import { WEBHOOK_CONFIG } from './types';
import type { Database } from '@/lib/db';
import { createLogger } from '@/lib/logger';

const logger = createLogger({ service: 'webhooks' });

/**
 * Build webhook payload with metadata
 */
function buildPayload(event: WebhookEvent, data: Record<string, unknown>) {
  return {
    event,
    timestamp: now(),
    data,
  };
}

/**
 * Deliver webhook via HTTP POST
 */
export async function deliverWebhook(
  db: Database,
  webhook: WebhookWithEvents,
  event: WebhookEvent,
  data: Record<string, unknown>,
  attempt: number = 1
): Promise<DeliveryResult> {
  const startTime = Date.now();
  const payload = buildPayload(event, data);
  const payloadJson = JSON.stringify(payload);

  let status = 0;
  let response: string | undefined;
  let success = false;
  let error: string | undefined;

  try {
    // Sign the payload
    const signature = await signPayload(payloadJson, webhook.secret);

    // Send HTTP POST with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), WEBHOOK_CONFIG.DELIVERY_TIMEOUT_MS);

    try {
      const httpResponse = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Pixelflare-Webhooks/1.0',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': event,
          'X-Webhook-ID': webhook.id,
          'X-Webhook-Delivery-Attempt': attempt.toString(),
        },
        body: payloadJson,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      status = httpResponse.status;
      success = httpResponse.ok; // 2xx status codes

      // Read response body (truncated)
      try {
        const responseText = await httpResponse.text();
        response = responseText.substring(0, WEBHOOK_CONFIG.MAX_RESPONSE_SIZE);
      } catch {
        response = undefined;
      }
    } catch (fetchError) {
      clearTimeout(timeoutId);

      if (fetchError instanceof Error) {
        if (fetchError.name === 'AbortError') {
          error = 'Request timeout';
        } else {
          error = fetchError.message;
        }
      } else {
        error = 'Unknown fetch error';
      }
    }
  } catch (signError) {
    error = signError instanceof Error ? signError.message : 'Signing error';
  }

  const durationMs = Date.now() - startTime;

  // Log delivery attempt
  await logDelivery(db, webhook.id, event, payload, status, response, durationMs, attempt);

  // Update failure count
  if (success) {
    await resetFailureCount(db, webhook.id);
    logger.debug('Webhook delivered successfully', {
      webhookId: webhook.id,
      event,
      status,
      durationMs,
    });
  } else {
    const failureCount = await incrementFailureCount(db, webhook.id);
    logger.warn('Webhook delivery failed', {
      webhookId: webhook.id,
      event,
      status,
      error,
      durationMs,
      failureCount,
    });

    // Auto-disable after too many failures
    if (failureCount >= WEBHOOK_CONFIG.MAX_FAILURE_COUNT) {
      await disableWebhook(db, webhook.id);
      logger.error('Webhook disabled after too many failures', {
        webhookId: webhook.id,
        failureCount,
      });
    }
  }

  return {
    success,
    status,
    response,
    duration_ms: durationMs,
    error,
  };
}
