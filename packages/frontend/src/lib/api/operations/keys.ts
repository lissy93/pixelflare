/**
 * API Keys API
 *
 * Management of API keys
 */

import type { ApiKeyResource, CreateApiKeyRequest } from '$shared/types';
import { apiRequest } from '../request';

export async function listApiKeys(
  fetch?: typeof globalThis.fetch
): Promise<{ data: ApiKeyResource[] }> {
  return apiRequest('/v1/keys', { errorContext: 'List API keys', fetch });
}

export async function createApiKey(
  data: CreateApiKeyRequest,
  fetch?: typeof globalThis.fetch
): Promise<ApiKeyResource> {
  return apiRequest('/v1/keys', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create API key',
    fetch,
  });
}

export async function revokeApiKey(keyId: string, fetch?: typeof globalThis.fetch): Promise<void> {
  return apiRequest(`/v1/keys/${keyId}`, {
    method: 'DELETE',
    errorContext: 'Revoke API key',
    fetch,
  });
}
