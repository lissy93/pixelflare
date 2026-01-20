/**
 * Pixelflare CDN - Webhooks API Route Schemas
 * OpenAPI route definitions for webhook endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { ErrorResponses } from './resources';

// Webhook event enum
const WebhookEventSchema = z.enum([
  'image.uploaded',
  'image.updated',
  'image.deleted',
  'image.permanently_deleted',
  'image.restored',
  'album.created',
  'album.updated',
  'album.deleted',
]);

// Webhook resource schema
const WebhookResourceSchema = z.object({
  id: z.string().openapi({ example: 'wh_abc123' }),
  url: z.string().url().openapi({ example: 'https://example.com/webhooks/pixelflare' }),
  events: z.array(WebhookEventSchema).openapi({ example: ['image.uploaded', 'image.deleted'] }),
  description: z.string().nullable().openapi({ example: 'Production webhook for image events' }),
  enabled: z.boolean().openapi({ example: true }),
  failure_count: z.number().int().openapi({ example: 0 }),
  last_triggered_at: z.string().nullable().openapi({ example: '2024-01-15T10:30:00Z' }),
  created_at: z.string().openapi({ example: '2024-01-01T00:00:00Z' }),
  updated_at: z.string().openapi({ example: '2024-01-15T10:30:00Z' }),
  secret: z.string().optional().openapi({ example: 'whsec_abc123...' }),
});

// Webhook delivery schema
const WebhookDeliverySchema = z.object({
  id: z.string().openapi({ example: 'whd_xyz789' }),
  event_type: z.string().openapi({ example: 'image.uploaded' }),
  status: z.number().int().openapi({ example: 200 }),
  duration_ms: z.number().int().nullable().openapi({ example: 145 }),
  attempt: z.number().int().openapi({ example: 1 }),
  delivered_at: z.string().openapi({ example: '2024-01-15T10:30:00Z' }),
});

// Create webhook request
const CreateWebhookRequestSchema = z.object({
  url: z.string().url().openapi({
    example: 'https://example.com/webhooks/pixelflare',
    description: 'HTTPS URL to receive webhook POST requests',
  }),
  events: z
    .array(WebhookEventSchema)
    .min(1)
    .openapi({
      example: ['image.uploaded', 'image.deleted'],
      description: 'Array of events to subscribe to',
    }),
  description: z.string().max(255).optional().openapi({
    example: 'Production webhook for image events',
    description: 'Optional description for this webhook',
  }),
});

// Update webhook request
const UpdateWebhookRequestSchema = z.object({
  url: z.string().url().optional().openapi({
    example: 'https://example.com/webhooks/pixelflare-v2',
  }),
  events: z
    .array(WebhookEventSchema)
    .min(1)
    .optional()
    .openapi({
      example: ['image.uploaded'],
    }),
  description: z.string().max(255).nullable().optional().openapi({
    example: 'Updated webhook description',
  }),
  enabled: z.boolean().optional().openapi({
    example: true,
  }),
});

// ====================================================================================
// POST /v1/webhooks - Create webhook
// ====================================================================================

export const createWebhookRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Webhooks'],
  summary: 'Create webhook',
  description:
    'Create a new webhook to receive HTTP POST notifications when events occur. Maximum 10 webhooks per user.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateWebhookRequestSchema,
        },
      },
    },
  },
  responses: {
    201: {
      content: {
        'application/json': {
          schema: WebhookResourceSchema,
        },
      },
      description: 'Webhook created successfully (secret only returned once)',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    429: ErrorResponses[429],
  },
});

// ====================================================================================
// GET /v1/webhooks - List webhooks
// ====================================================================================

export const listWebhooksRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Webhooks'],
  summary: 'List webhooks',
  description: 'Get all webhooks for the authenticated user',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            webhooks: z.array(WebhookResourceSchema.omit({ secret: true })),
          }),
        },
      },
      description: 'List of webhooks (secrets not included)',
    },
    401: ErrorResponses[401],
    429: ErrorResponses[429],
  },
});

// ====================================================================================
// GET /v1/webhooks/{id} - Get webhook
// ====================================================================================

export const getWebhookRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Webhooks'],
  summary: 'Get webhook',
  description: 'Get details of a specific webhook',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      id: z.string().openapi({ example: 'wh_abc123' }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: WebhookResourceSchema.omit({ secret: true }),
        },
      },
      description: 'Webhook details (secret not included)',
    },
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
  },
});

// ====================================================================================
// PATCH /v1/webhooks/{id} - Update webhook
// ====================================================================================

export const updateWebhookRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Webhooks'],
  summary: 'Update webhook',
  description: 'Update webhook URL, events, description, or enabled status',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({ example: 'wh_abc123' }),
    }),
    body: {
      content: {
        'application/json': {
          schema: UpdateWebhookRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: WebhookResourceSchema.omit({ secret: true }),
        },
      },
      description: 'Webhook updated successfully',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
  },
});

// ====================================================================================
// DELETE /v1/webhooks/{id} - Delete webhook
// ====================================================================================

export const deleteWebhookRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Webhooks'],
  summary: 'Delete webhook',
  description: 'Permanently delete a webhook',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({ example: 'wh_abc123' }),
    }),
  },
  responses: {
    204: {
      description: 'Webhook deleted successfully',
    },
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
  },
});

// ====================================================================================
// POST /v1/webhooks/{id}/test - Test webhook
// ====================================================================================

export const testWebhookRoute = createRoute({
  method: 'post',
  path: '/{id}/test',
  tags: ['Webhooks'],
  summary: 'Test webhook',
  description: 'Send a test event to verify webhook is configured correctly',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({ example: 'wh_abc123' }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            status: z.number().int(),
            duration_ms: z.number().int(),
            message: z.string(),
          }),
        },
      },
      description: 'Test result',
    },
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
  },
});

// ====================================================================================
// GET /v1/webhooks/{id}/deliveries - List deliveries
// ====================================================================================

export const listDeliveriesRoute = createRoute({
  method: 'get',
  path: '/{id}/deliveries',
  tags: ['Webhooks'],
  summary: 'List webhook deliveries',
  description: 'Get recent delivery attempts for a webhook (last 100)',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      id: z.string().openapi({ example: 'wh_abc123' }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            deliveries: z.array(WebhookDeliverySchema),
          }),
        },
      },
      description: 'List of recent deliveries',
    },
    401: ErrorResponses[401],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
  },
});
