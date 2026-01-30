/**
 * Albums API
 *
 * CRUD operations for albums
 */

import type { AlbumResource, CreateAlbumRequest, UpdateAlbumRequest } from '$shared/types';
import { apiRequest } from '../request';

export async function listAlbums(
  fetch?: typeof globalThis.fetch,
  sessionCookie?: string
): Promise<{ data: AlbumResource[] }> {
  return apiRequest('/v1/albums', { errorContext: 'List albums', fetch, sessionCookie });
}

export async function createAlbum(
  data: CreateAlbumRequest,
  fetch?: typeof globalThis.fetch
): Promise<AlbumResource> {
  return apiRequest('/v1/albums', {
    method: 'POST',
    body: JSON.stringify(data),
    errorContext: 'Create album',
    fetch,
  });
}

export async function getAlbum(
  slug: string,
  fetch?: typeof globalThis.fetch
): Promise<AlbumResource> {
  return apiRequest(`/v1/albums/${slug}`, {
    errorContext: 'Get album',
    fetch,
  });
}

export async function updateAlbum(
  slug: string,
  data: UpdateAlbumRequest,
  fetch?: typeof globalThis.fetch
): Promise<AlbumResource> {
  return apiRequest(`/v1/albums/${slug}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
    errorContext: 'Update album',
    fetch,
  });
}

export async function deleteAlbum(slug: string, fetch?: typeof globalThis.fetch): Promise<void> {
  return apiRequest(`/v1/albums/${slug}`, {
    method: 'DELETE',
    errorContext: 'Delete album',
    fetch,
  });
}
