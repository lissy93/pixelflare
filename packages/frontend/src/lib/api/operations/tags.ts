/**
 * Tags API
 *
 * CRUD operations for tags
 */

import type { TagResource, CreateTagRequest, UpdateTagRequest } from '$shared/types';
import { apiRequest } from '../request';

export async function listTags(
  fetch?: typeof globalThis.fetch,
  sessionCookie?: string
): Promise<{ data: TagResource[] }> {
  return apiRequest('/v1/tags', { errorContext: 'List tags', fetch, sessionCookie });
}

export async function createTag(
  data: CreateTagRequest,
  fetch?: typeof globalThis.fetch
): Promise<TagResource> {
  return apiRequest('/v1/tags', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create tag',
    fetch,
  });
}

export async function getTag(
  tagSlug: string,
  fetch?: typeof globalThis.fetch
): Promise<TagResource> {
  return apiRequest(`/v1/tags/${tagSlug}`, {
    errorContext: 'Get tag',
    fetch,
  });
}

export async function updateTag(
  tagSlug: string,
  data: UpdateTagRequest,
  fetch?: typeof globalThis.fetch
): Promise<TagResource> {
  return apiRequest(`/v1/tags/${tagSlug}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
    errorContext: 'Update tag',
    fetch,
  });
}

export async function deleteTag(tagSlug: string, fetch?: typeof globalThis.fetch): Promise<void> {
  return apiRequest(`/v1/tags/${tagSlug}`, {
    method: 'DELETE',
    errorContext: 'Delete tag',
    fetch,
  });
}
