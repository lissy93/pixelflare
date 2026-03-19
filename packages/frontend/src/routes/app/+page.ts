import { listImages, listTags, listAlbums, listFavourites } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { SSR_ENABLED } from '$lib/config/ssr';
import type { PageLoad } from './$types';

export const ssr = SSR_ENABLED;

export const load: PageLoad = async ({ fetch, parent }) => {
  const parentData = await parent();
  const sessionToken =
    'sessionToken' in parentData ? (parentData.sessionToken as string | undefined) : undefined;

  try {
    // Tags and albums are also loaded into stores (seed) for SidebarNav and filters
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
    handleError(error, { operation: 'Load dashboard data', component: 'HomePage' });
    return { images: [], tags: [], albums: [], favourites: [] };
  }
};
