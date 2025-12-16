/**
 * Public Profile API
 *
 * Public (unauthenticated) endpoints for viewing user profiles
 */

import type {
  PublicProfileResource,
  AlbumResource,
  ImageResource,
  PaginatedResponse,
} from '@pixflare/shared/types';
import { apiRequest } from '../request';

export async function getPublicProfile(
  owner: string,
  fetch?: typeof globalThis.fetch
): Promise<PublicProfileResource> {
  return apiRequest(`/v1/public/users/${owner}`, {
    errorContext: 'Get public profile',
    fetch,
  });
}

export async function listPublicAlbums(
  owner: string,
  options?: { limit?: number; cursor?: string },
  fetch?: typeof globalThis.fetch
): Promise<PaginatedResponse<AlbumResource>> {
  const params = new URLSearchParams();
  if (options?.limit) params.set('limit', String(options.limit));
  if (options?.cursor) params.set('cursor', options.cursor);

  const queryString = params.toString();
  const url = `/v1/public/users/${owner}/albums${queryString ? `?${queryString}` : ''}`;

  return apiRequest(url, {
    errorContext: 'List public albums',
    fetch,
  });
}

export async function getPublicAlbum(
  owner: string,
  albumSlug: string,
  options?: { limit?: number; cursor?: string },
  fetch?: typeof globalThis.fetch
): Promise<{ album: AlbumResource; images: PaginatedResponse<ImageResource> }> {
  const params = new URLSearchParams();
  if (options?.limit) params.set('limit', String(options.limit));
  if (options?.cursor) params.set('cursor', options.cursor);

  const queryString = params.toString();
  const url = `/v1/public/users/${owner}/albums/${albumSlug}${queryString ? `?${queryString}` : ''}`;

  return apiRequest(url, {
    errorContext: 'Get public album',
    fetch,
  });
}

export async function listPublicImages(
  owner: string,
  options?: { limit?: number; cursor?: string },
  fetch?: typeof globalThis.fetch
): Promise<PaginatedResponse<ImageResource>> {
  const params = new URLSearchParams();
  if (options?.limit) params.set('limit', String(options.limit));
  if (options?.cursor) params.set('cursor', options.cursor);

  const queryString = params.toString();
  const url = `/v1/public/users/${owner}/images${queryString ? `?${queryString}` : ''}`;

  return apiRequest(url, {
    errorContext: 'List public images',
    fetch,
  });
}

export async function getPublicImage(
  owner: string,
  albumSlug: string,
  filename: string,
  fetch?: typeof globalThis.fetch
): Promise<{ image: ImageResource; album: AlbumResource }> {
  const url = `/v1/public/users/${owner}/albums/${albumSlug}/images/${filename}`;

  return apiRequest(url, {
    errorContext: 'Get public image',
    fetch,
  });
}
