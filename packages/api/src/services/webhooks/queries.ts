/**
 * Webhook Service - Database Queries
 * CRUD operations for webhooks and delivery logs
 */

import { webhooks, webhookDeliveries } from '@database';
import { eq, and, desc } from 'drizzle-orm';
import type { WebhookEvent, CreateWebhookRequest, UpdateWebhookRequest } from '@pixflare/shared/types';
import { generateShortId, now } from '@pixflare/shared/utils';
import type { WebhookWithEvents } from './types';
import { WEBHOOK_CONFIG } from './types';
import { generateWebhookSecret } from './validation';
import type { Database } from '@/lib/db';
import { NotFoundError } from '@/lib/errors';

/**
 * List all webhooks for a user
 */
export async function listWebhooks(db: Database, owner: string): Promise<WebhookWithEvents[]> {
  const results = await db.select().from(webhooks).where(eq(webhooks.owner, owner)).all();

  return results.map(wh => ({
    ...wh,
    events: JSON.parse(wh.events) as WebhookEvent[],
  }));
}

/**
 * Get a webhook by ID
 */
export async function getWebhook(
  db: Database,
  webhookId: string,
  owner: string
): Promise<WebhookWithEvents> {
  const result = await db
    .select()
    .from(webhooks)
    .where(and(eq(webhooks.id, webhookId), eq(webhooks.owner, owner)))
    .get();

  if (!result) {
    throw new NotFoundError('Webhook not found');
  }

  return {
    ...result,
    events: JSON.parse(result.events) as WebhookEvent[],
  };
}

/**
 * Create a new webhook
 */
export async function createWebhook(
  db: Database,
  owner: string,
  request: CreateWebhookRequest
): Promise<WebhookWithEvents> {
  const id = `wh_${generateShortId()}`;
  const secret = generateWebhookSecret();
  const timestamp = now();

  await db.insert(webhooks).values({
    id,
    owner,
    url: request.url,
    events: JSON.stringify(request.events),
    description: request.description || null,
    secret,
    enabled: 1,
    failure_count: 0,
    last_triggered_at: null,
    created_at: timestamp,
    updated_at: timestamp,
  });

  return {
    id,
    owner,
    url: request.url,
    events: request.events,
    description: request.description || null,
    secret,
    enabled: 1,
    failure_count: 0,
    last_triggered_at: null,
    created_at: timestamp,
    updated_at: timestamp,
  };
}

/**
 * Update a webhook
 */
export async function updateWebhook(
  db: Database,
  webhookId: string,
  owner: string,
  request: UpdateWebhookRequest
): Promise<WebhookWithEvents> {
  // Verify ownership
  await getWebhook(db, webhookId, owner);

  const updates: Record<string, unknown> = {
    updated_at: now(),
  };

  if (request.url !== undefined) updates.url = request.url;
  if (request.events !== undefined) updates.events = JSON.stringify(request.events);
  if (request.description !== undefined) updates.description = request.description;
  if (request.enabled !== undefined) updates.enabled = request.enabled ? 1 : 0;

  await db.update(webhooks).set(updates).where(eq(webhooks.id, webhookId));

  return getWebhook(db, webhookId, owner);
}

/**
 * Delete a webhook
 */
export async function deleteWebhook(db: Database, webhookId: string, owner: string): Promise<void> {
  // Verify ownership first
  await getWebhook(db, webhookId, owner);

  await db.delete(webhooks).where(eq(webhooks.id, webhookId));
}

/**
 * Get webhooks that should be triggered for an event
 */
export async function getWebhooksForEvent(
  db: Database,
  owner: string,
  event: WebhookEvent
): Promise<WebhookWithEvents[]> {
  const allWebhooks = await db
    .select()
    .from(webhooks)
    .where(and(eq(webhooks.owner, owner), eq(webhooks.enabled, 1)))
    .all();

  // Filter by event type
  return allWebhooks
    .filter(wh => {
      const events = JSON.parse(wh.events) as WebhookEvent[];
      return events.includes(event);
    })
    .map(wh => ({
      ...wh,
      events: JSON.parse(wh.events) as WebhookEvent[],
    }));
}

/**
 * Update last_triggered_at timestamp
 */
export async function updateLastTriggered(db: Database, webhookId: string): Promise<void> {
  await db
    .update(webhooks)
    .set({ last_triggered_at: now() })
    .where(eq(webhooks.id, webhookId));
}

/**
 * Increment failure count
 */
export async function incrementFailureCount(db: Database, webhookId: string): Promise<number> {
  const webhook = await db
    .select({ failure_count: webhooks.failure_count })
    .from(webhooks)
    .where(eq(webhooks.id, webhookId))
    .get();

  if (!webhook) return 0;

  const newCount = webhook.failure_count + 1;
  await db
    .update(webhooks)
    .set({ failure_count: newCount })
    .where(eq(webhooks.id, webhookId));

  return newCount;
}

/**
 * Reset failure count (on successful delivery)
 */
export async function resetFailureCount(db: Database, webhookId: string): Promise<void> {
  await db.update(webhooks).set({ failure_count: 0 }).where(eq(webhooks.id, webhookId));
}

/**
 * Disable webhook (after too many failures)
 */
export async function disableWebhook(db: Database, webhookId: string): Promise<void> {
  await db
    .update(webhooks)
    .set({ enabled: 0, updated_at: now() })
    .where(eq(webhooks.id, webhookId));
}

/**
 * Count webhooks for a user (for quota enforcement)
 */
export async function countWebhooks(db: Database, owner: string): Promise<number> {
  const result = await db
    .select({ id: webhooks.id })
    .from(webhooks)
    .where(eq(webhooks.owner, owner))
    .all();

  return result.length;
}

/**
 * Log a webhook delivery attempt
 */
export async function logDelivery(
  db: Database,
  webhookId: string,
  eventType: string,
  payload: unknown,
  status: number,
  response: string | undefined,
  durationMs: number,
  attempt: number
): Promise<void> {
  const id = `whd_${generateShortId()}`;

  // Truncate response to max size
  const truncatedResponse = response?.substring(0, 1024) || null;

  await db.insert(webhookDeliveries).values({
    id,
    webhook_id: webhookId,
    event_type: eventType,
    payload: JSON.stringify(payload),
    status,
    response: truncatedResponse,
    duration_ms: durationMs,
    attempt,
    delivered_at: now(),
  });
}

/**
 * Get recent deliveries for a webhook
 */
export async function getRecentDeliveries(db: Database, webhookId: string, owner: string) {
  // Verify ownership first
  await getWebhook(db, webhookId, owner);

  return db
    .select({
      id: webhookDeliveries.id,
      event_type: webhookDeliveries.event_type,
      status: webhookDeliveries.status,
      duration_ms: webhookDeliveries.duration_ms,
      attempt: webhookDeliveries.attempt,
      delivered_at: webhookDeliveries.delivered_at,
    })
    .from(webhookDeliveries)
    .where(eq(webhookDeliveries.webhook_id, webhookId))
    .orderBy(desc(webhookDeliveries.delivered_at))
    .limit(WEBHOOK_CONFIG.MAX_DELIVERY_HISTORY)
    .all();
}
