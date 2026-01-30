import { listImages, listTags, listAlbums, listFavourites } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { SSR_ENABLED } from '$lib/config/ssr';
import type { PageLoad } from './$types';

// SSR configuration based on auth mode (auto-detects or uses VITE_DISABLE_SSR override)
export const ssr = SSR_ENABLED;

export const load: PageLoad = async ({ fetch, parent }) => {
  // Get session cookie from parent layout (for SSR auth)
  const parentData = await parent();
  const sessionToken =
    'sessionToken' in parentData ? (parentData.sessionToken as string | undefined) : undefined;

  try {
    const [imagesRes, tagsRes, albumsRes, favouritesRes] = await Promise.all([
      listImages({ limit: 12 }, fetch, sessionToken),
      listTags(fetch, sessionToken),
      listAlbums(fetch, sessionToken),
      listFavourites(undefined, fetch, sessionToken),
    ]);

    return {
      images: imagesRes.data,
      tags: tagsRes.data,
      albums: albumsRes.data,
      favourites: favouritesRes.data,
    };
  } catch (error) {
    // NEVER throw - return empty data to avoid 500 errors
    handleError(error, { operation: 'Load dashboard data', component: 'HomePage' });
    return {
      images: [],
      tags: [],
      albums: [],
      favourites: [],
    };
  }
};
