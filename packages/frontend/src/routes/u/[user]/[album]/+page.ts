/**
 * Public album page - Load function
 * Fetches public album and its public/inherit images
 */

import { error } from '@sveltejs/kit';
import { handleWarn } from '$lib/utils/errors';
import { getPublicAlbum, getPublicProfile } from '$lib/api/client';
import { PAGINATION } from '@pixflare/config';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
  const owner = params.user;
  const albumSlug = params.album;

  try {
    const [{ album, images: imagesResponse }, profile] = await Promise.all([
      getPublicAlbum(owner, albumSlug, { limit: PAGINATION.DEFAULT_LIMIT }, fetch),
      getPublicProfile(owner, fetch),
    ]);

    return {
      album,
      images: imagesResponse.data,
      profile,
      owner,
    };
  } catch (err) {
    handleWarn(err, { operation: 'Load public album', component: 'PublicAlbumPage' });
    throw error(404, 'Album not found');
  }
};
