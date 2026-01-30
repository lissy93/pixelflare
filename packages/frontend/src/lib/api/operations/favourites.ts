/**
 * Favourites API
 *
 * Manage user's favourite images
 */

import type { ImageResource, PaginatedResponse } from '$shared/types';
import { apiRequest } from '../request';

export async function addFavourite(
  imageId: string,
  fetch?: typeof globalThis.fetch
): Promise<void> {
  return apiRequest(`/v1/images/${imageId}/favourite`, {
    method: 'POST',
    errorContext: 'Add to favourites',
    fetch,
  });
}

export async function removeFavourite(
  imageId: string,
  fetch?: typeof globalThis.fetch
): Promise<void> {
  return apiRequest(`/v1/images/${imageId}/favourite`, {
    method: 'DELETE',
    errorContext: 'Remove from favourites',
    fetch,
  });
}

export async function listFavourites(
  params?: { limit?: number; cursor?: string },
  fetch?: typeof globalThis.fetch,
  sessionCookie?: string
): Promise<PaginatedResponse<ImageResource>> {
  const queryParams = new URLSearchParams();
  if (params?.limit) queryParams.set('limit', params.limit.toString());
  if (params?.cursor) queryParams.set('cursor', params.cursor);

  const query = queryParams.toString();
  return apiRequest(`/v1/favourites${query ? `?${query}` : ''}`, {
    errorContext: 'List favourites',
    fetch,
    sessionCookie,
  });
}
