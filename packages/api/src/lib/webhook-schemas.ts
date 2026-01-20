/**
 * Webhook Payload Schemas for OpenAPI Documentation
 *
 * These schemas define the structure of webhook payloads sent to webhook endpoints.
 * They're used for OpenAPI documentation and validation.
 */

import { z } from '@hono/zod-openapi';

/**
 * Base webhook payload structure
 */
const WebhookPayloadBase = z.object({
  event: z.string().describe('The type of event that triggered this webhook'),
  timestamp: z.string().describe('ISO 8601 timestamp when the event occurred'),
  data: z.record(z.string(), z.unknown()),
});

/**
 * Image uploaded event payload
 */
export const ImageUploadedPayloadSchema = WebhookPayloadBase.extend({
  event: z.literal('image.uploaded'),
  data: z.object({
    image_id: z.string().describe('Unique identifier for the uploaded image'),
  }),
}).openapi('ImageUploadedPayload', {
  description: 'Webhook payload sent when an image is successfully uploaded',
});

/**
 * Image updated event payload
 */
export const ImageUpdatedPayloadSchema = WebhookPayloadBase.extend({
  event: z.literal('image.updated'),
  data: z.object({
    image_id: z.string().describe('Unique identifier for the updated image'),
  }),
}).openapi('ImageUpdatedPayload', {
  description: 'Webhook payload sent when an image metadata is updated',
});

/**
 * Image deleted event payload
 */
export const ImageDeletedPayloadSchema = WebhookPayloadBase.extend({
  event: z.literal('image.deleted'),
  data: z.object({
    image_id: z.string().describe('Unique identifier for the soft-deleted image'),
  }),
}).openapi('ImageDeletedPayload', {
  description: 'Webhook payload sent when an image is soft-deleted',
});

/**
 * Image restored event payload
 */
export const ImageRestoredPayloadSchema = WebhookPayloadBase.extend({
  event: z.literal('image.restored'),
  data: z.object({
    image_id: z.string().describe('Unique identifier for the restored image'),
  }),
}).openapi('ImageRestoredPayload', {
  description: 'Webhook payload sent when a soft-deleted image is restored',
});

/**
 * Image permanently deleted event payload
 */
export const ImagePermanentlyDeletedPayloadSchema = WebhookPayloadBase.extend({
  event: z.literal('image.permanently_deleted'),
  data: z.object({
    image_id: z.string().describe('Unique identifier for the permanently deleted image'),
  }),
}).openapi('ImagePermanentlyDeletedPayload', {
  description: 'Webhook payload sent when an image is permanently deleted after retention period',
});

/**
 * Album created event payload
 */
export const AlbumCreatedPayloadSchema = WebhookPayloadBase.extend({
  event: z.literal('album.created'),
  data: z.object({
    album: z.string().describe('Album slug identifier'),
  }),
}).openapi('AlbumCreatedPayload', {
  description: 'Webhook payload sent when a new album is created',
});

/**
 * Album updated event payload
 */
export const AlbumUpdatedPayloadSchema = WebhookPayloadBase.extend({
  event: z.literal('album.updated'),
  data: z.object({
    album: z.string().describe('Album slug identifier'),
  }),
}).openapi('AlbumUpdatedPayload', {
  description: 'Webhook payload sent when album metadata is updated',
});

/**
 * Album deleted event payload
 */
export const AlbumDeletedPayloadSchema = WebhookPayloadBase.extend({
  event: z.literal('album.deleted'),
  data: z.object({
    album: z.string().describe('Album slug identifier'),
  }),
}).openapi('AlbumDeletedPayload', {
  description: 'Webhook payload sent when an album is deleted',
});

/**
 * Webhook signature headers
 */
export const WebhookHeadersSchema = z.object({
  'X-Webhook-Signature': z
    .string()
    .describe('HMAC-SHA256 signature of the request body using your webhook secret'),
  'X-Webhook-Event': z.string().describe('The type of event that triggered this webhook'),
  'X-Webhook-ID': z.string().describe('Unique identifier for this webhook endpoint'),
  'X-Webhook-Delivery-Attempt': z
    .string()
    .describe('Delivery attempt number (1-4, with automatic retries on failure)'),
});
