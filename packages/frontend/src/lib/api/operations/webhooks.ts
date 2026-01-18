/**
 * Webhooks API
 *
 * CRUD operations for webhook management
 */

import type {
  WebhookResource,
  WebhookDeliveryResource,
  CreateWebhookRequest,
  UpdateWebhookRequest,
} from '$shared/types';
import { apiRequest } from '../request';

export async function listWebhooks(
  fetch?: typeof globalThis.fetch
): Promise<{ data: WebhookResource[] }> {
  return apiRequest('/v1/webhooks', {
    errorContext: 'List webhooks',
    fetch,
  });
}

export async function createWebhook(
  data: CreateWebhookRequest,
  fetch?: typeof globalThis.fetch
): Promise<WebhookResource> {
  return apiRequest('/v1/webhooks', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create webhook',
    fetch,
  });
}

export async function getWebhook(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<WebhookResource> {
  return apiRequest(`/v1/webhooks/${id}`, {
    errorContext: 'Get webhook',
    fetch,
  });
}

export async function updateWebhook(
  id: string,
  data: UpdateWebhookRequest,
  fetch?: typeof globalThis.fetch
): Promise<WebhookResource> {
  return apiRequest(`/v1/webhooks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
    errorContext: 'Update webhook',
    fetch,
  });
}

export async function deleteWebhook(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<void> {
  return apiRequest(`/v1/webhooks/${id}`, {
    method: 'DELETE',
    errorContext: 'Delete webhook',
    fetch,
  });
}

export async function testWebhook(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<{ success: boolean; message: string }> {
  return apiRequest(`/v1/webhooks/${id}/test`, {
    method: 'POST',
    errorContext: 'Test webhook',
    fetch,
  });
}

export async function listWebhookDeliveries(
  id: string,
  params?: {
    limit?: number;
    status?: number;
  },
  fetch?: typeof globalThis.fetch
): Promise<{ data: WebhookDeliveryResource[] }> {
  const queryParams = new URLSearchParams();
  if (params?.limit) queryParams.set('limit', params.limit.toString());
  if (params?.status !== undefined) queryParams.set('status', params.status.toString());

  const query = queryParams.toString();
  return apiRequest(`/v1/webhooks/${id}/deliveries${query ? `?${query}` : ''}`, {
    errorContext: 'List webhook deliveries',
    fetch,
  });
}
