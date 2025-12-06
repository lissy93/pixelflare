/**
 * Custom Domain API
 *
 * Custom domain configuration operations
 */

import type { CustomDomainResource } from '@pixflare/shared/types';
import { apiRequest } from '../request';

export async function getCustomDomain(
  fetch?: typeof globalThis.fetch
): Promise<CustomDomainResource> {
  return apiRequest('/v1/custom-domain', { errorContext: 'Get custom domain', fetch });
}

export async function createCustomDomain(
  hostname: string,
  fetch?: typeof globalThis.fetch
): Promise<CustomDomainResource> {
  return apiRequest('/v1/custom-domain', {
    method: 'POST',
    body: JSON.stringify({ hostname }),
    errorContext: 'Create custom domain',
    fetch,
  });
}

export async function verifyCustomDomain(
  fetch?: typeof globalThis.fetch
): Promise<{ status: string; message: string }> {
  return apiRequest('/v1/custom-domain/verify', {
    method: 'POST',
    errorContext: 'Verify custom domain',
    fetch,
  });
}

export async function deleteCustomDomain(fetch?: typeof globalThis.fetch): Promise<void> {
  return apiRequest('/v1/custom-domain', {
    method: 'DELETE',
    errorContext: 'Delete custom domain',
    fetch,
  });
}
