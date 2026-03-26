/**
 * Webhooks API Routes
 * CRUD endpoints for webhook management
 */

import { RATE_LIMITS } from '@pixflare/config';
import type {
  WebhookResource,
  WebhookDeliveryResource,
  CreateWebhookRequest,
  UpdateWebhookRequest,
} from '@pixflare/shared/types';
import { ValidationError, QuotaExceededError } from '@/lib/errors';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import { createRateLimitMiddleware } from '@/middleware/rate-limiter';
import {
  createWebhookRoute,
  listWebhooksRoute,
  getWebhookRoute,
  updateWebhookRoute,
  deleteWebhookRoute,
  testWebhookRoute,
  listDeliveriesRoute,
} from '@/schemas/webhooks';
import {
  listWebhooks,
  getWebhook,
  createWebhook,
  updateWebhook,
  deleteWebhook,
  countWebhooks,
  getRecentDeliveries,
  validateWebhookUrl,
  deliverWebhook,
  WEBHOOK_CONFIG,
} from '@/services/webhooks';

export const webhooksRouter = createRouter();

// Apply scope requirements based on HTTP method
webhooksRouter.use('*', requireScopesByMethod());

/**
 * POST /webhooks - Create webhook
 */
webhooksRouter.openapi(createWebhookRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const request = c.req.valid('json') as CreateWebhookRequest;

  // Validate URL
  validateWebhookUrl(request.url);

  // Check quota (max 10 webhooks per user)
  const currentCount = await countWebhooks(db, auth.owner);
  if (currentCount >= WEBHOOK_CONFIG.MAX_WEBHOOKS_PER_USER) {
    throw new QuotaExceededError(
      `Maximum ${WEBHOOK_CONFIG.MAX_WEBHOOKS_PER_USER} webhooks allowed per user`
    );
  }

  // Create webhook
  const webhook = await createWebhook(db, auth.owner, request);

  // Convert to resource format (include secret on creation only!)
  const resource: WebhookResource = {
    id: webhook.id,
    url: webhook.url,
    events: webhook.events,
    description: webhook.description,
    enabled: webhook.enabled === 1,
    failure_count: webhook.failure_count,
    last_triggered_at: webhook.last_triggered_at,
    created_at: webhook.created_at,
    updated_at: webhook.updated_at,
    secret: webhook.secret, // Only returned on creation!
  };

  return c.json(resource, 201);
});

/**
 * GET /webhooks - List webhooks
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
webhooksRouter.openapi(listWebhooksRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');

  const webhooks = await listWebhooks(db, auth.owner);

  // Convert to resource format (no secrets)
  const resources: Omit<WebhookResource, 'secret'>[] = webhooks.map((wh) => ({
    id: wh.id,
    url: wh.url,
    events: wh.events,
    description: wh.description,
    enabled: wh.enabled === 1,
    failure_count: wh.failure_count,
    last_triggered_at: wh.last_triggered_at,
    created_at: wh.created_at,
    updated_at: wh.updated_at,
  }));

  return c.json({ data: resources });
});

/**
 * GET /webhooks/{id} - Get webhook
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
webhooksRouter.openapi(getWebhookRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const { id } = c.req.valid('param');

  const webhook = await getWebhook(db, id, auth.owner);

  // Convert to resource format (no secret)
  const resource: Omit<WebhookResource, 'secret'> = {
    id: webhook.id,
    url: webhook.url,
    events: webhook.events,
    description: webhook.description,
    enabled: webhook.enabled === 1,
    failure_count: webhook.failure_count,
    last_triggered_at: webhook.last_triggered_at,
    created_at: webhook.created_at,
    updated_at: webhook.updated_at,
  };

  return c.json(resource);
});

/**
 * PATCH /webhooks/{id} - Update webhook
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
webhooksRouter.openapi(updateWebhookRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const { id } = c.req.valid('param');
  const request = c.req.valid('json') as UpdateWebhookRequest;

  // Validate URL if provided
  if (request.url) {
    validateWebhookUrl(request.url);
  }

  // Update webhook
  const webhook = await updateWebhook(db, id, auth.owner, request);

  // Convert to resource format (no secret)
  const resource: Omit<WebhookResource, 'secret'> = {
    id: webhook.id,
    url: webhook.url,
    events: webhook.events,
    description: webhook.description,
    enabled: webhook.enabled === 1,
    failure_count: webhook.failure_count,
    last_triggered_at: webhook.last_triggered_at,
    created_at: webhook.created_at,
    updated_at: webhook.updated_at,
  };

  return c.json(resource);
});

/**
 * DELETE /webhooks/{id} - Delete webhook
 */
webhooksRouter.openapi(deleteWebhookRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const { id } = c.req.valid('param');

  await deleteWebhook(db, id, auth.owner);

  return c.body(null, 204);
});

/**
 * POST /webhooks/{id}/test - Test webhook
 * Rate limited to prevent abuse as outbound HTTP amplifier
 */
webhooksRouter.use(
  '/:id/test',
  createRateLimitMiddleware({
    limit: RATE_LIMITS.webhookTest.limit,
    windowMs: RATE_LIMITS.webhookTest.window,
    keyPrefix: 'ratelimit:webhook-test',
  })
);

// @ts-expect-error - Handler returns success, errors thrown by middleware
webhooksRouter.openapi(testWebhookRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const { id } = c.req.valid('param');

  // Get webhook
  const webhook = await getWebhook(db, id, auth.owner);

  // Check if enabled
  if (!webhook.enabled) {
    throw new ValidationError('Cannot test disabled webhook');
  }

  // Send test event
  const result = await deliverWebhook(db, webhook, 'image.uploaded', {
    test: true,
    message: 'This is a test webhook delivery',
    triggered_by: auth.owner,
  });

  return c.json({
    success: result.success,
    status: result.status,
    duration_ms: result.duration_ms,
    message: result.success
      ? 'Test webhook delivered successfully'
      : `Test webhook failed: ${result.error || `HTTP ${result.status}`}`,
  });
});

/**
 * GET /webhooks/{id}/deliveries - List deliveries
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
webhooksRouter.openapi(listDeliveriesRoute, async (c) => {
  const auth = c.get('auth');
  const db = c.get('db');
  const { id } = c.req.valid('param');

  const deliveries = await getRecentDeliveries(db, id, auth.owner);

  // Convert to resource format
  const resources: WebhookDeliveryResource[] = deliveries.map((d) => ({
    id: d.id,
    event_type: d.event_type,
    status: d.status,
    duration_ms: d.duration_ms,
    attempt: d.attempt,
    delivered_at: d.delivered_at,
  }));

  return c.json({ data: resources });
});
