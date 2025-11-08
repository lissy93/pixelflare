/**
 * Favourites API
 *
 * Manage user's favourite images
 */

import type { ImageResource } from '$shared/types';
import { apiRequest } from '../request';

export async function addFavourite(imageId: string, fetch?: typeof globalThis.fetch): Promise<void> {
  return apiRequest(`/v1/images/${imageId}/favourite`, {
    method: 'POST',
    errorContext: 'Add to favourites',
    fetch
  });
}

export async function removeFavourite(imageId: string, fetch?: typeof globalThis.fetch): Promise<void> {
  return apiRequest(`/v1/images/${imageId}/favourite`, {
    method: 'DELETE',
    errorContext: 'Remove from favourites',
    fetch
  });
}

export async function listFavourites(fetch?: typeof globalThis.fetch): Promise<{ data: ImageResource[] }> {
  return apiRequest('/v1/favourites', {
    errorContext: 'List favourites',
    fetch
  });
}
