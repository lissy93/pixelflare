import { listImages, listTags, listAlbums, listFavourites } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import type { PageLoad } from './$types';

// Disable SSR since auth cookies don't cross subdomains (app.pixelflare.cc -> api.pixelflare.cc)
export const ssr = false;

export const load: PageLoad = async ({ fetch }) => {
  try {
    const [imagesRes, tagsRes, albumsRes, favouritesRes] = await Promise.all([
      listImages({ limit: 12 }, fetch),
      listTags(fetch),
      listAlbums(fetch),
      listFavourites(undefined, fetch),
    ]);

    return {
      images: imagesRes.data,
      tags: tagsRes.data,
      albums: albumsRes.data,
      favourites: favouritesRes.data,
    };
  } catch (error) {
    handleError(error, { operation: 'Load dashboard data', component: 'HomePage' });
    return {
      images: [],
      tags: [],
      albums: [],
      favourites: [],
    };
  }
};
