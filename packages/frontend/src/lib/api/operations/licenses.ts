/**
 * Custom Licenses API
 * CRUD operations for user-defined license management
 */

import type {
  CustomLicenseResource,
  CreateCustomLicenseRequest,
  UpdateCustomLicenseRequest,
} from '$shared/types';
import { apiRequest } from '../request';

export async function listCustomLicenses(
  fetch?: typeof globalThis.fetch
): Promise<{ data: CustomLicenseResource[] }> {
  return apiRequest('/v1/licenses', {
    errorContext: 'List custom licenses',
    fetch,
  });
}

export async function createCustomLicense(
  data: CreateCustomLicenseRequest,
  fetch?: typeof globalThis.fetch
): Promise<CustomLicenseResource> {
  return apiRequest('/v1/licenses', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create custom license',
    fetch,
  });
}

export async function updateCustomLicense(
  id: string,
  data: UpdateCustomLicenseRequest,
  fetch?: typeof globalThis.fetch
): Promise<CustomLicenseResource> {
  return apiRequest(`/v1/licenses/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
    errorContext: 'Update custom license',
    fetch,
  });
}

export async function deleteCustomLicense(
  id: string,
  fetch?: typeof globalThis.fetch
): Promise<void> {
  return apiRequest(`/v1/licenses/${id}`, {
    method: 'DELETE',
    errorContext: 'Delete custom license',
    fetch,
  });
}
