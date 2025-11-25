import type { PageLoad } from './$types';
import { listImages, listAlbums } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { PAGINATION } from '@pixflare/config';
import { error } from '@sveltejs/kit';

// Disable SSR - requires client-side auth
export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
  try {
    const albumSlug = params.album;

    // Fetch album details and images
    const [albumsRes, imagesRes] = await Promise.all([
      listAlbums(fetch),
      listImages({ album: albumSlug, limit: PAGINATION.DEFAULT_LIMIT }, fetch),
    ]);

    // Find the specific album
    const album = albumsRes.data.find((a) => a.album === albumSlug);

    if (!album) {
      throw error(404, `Album "${albumSlug}" not found`);
    }

    return {
      album,
      images: imagesRes.data,
      nextCursor: imagesRes.next_cursor,
    };
  } catch (err: unknown) {
    if ((err as { status?: number }).status === 404) {
      throw err;
    }

    handleError(err, {
      operation: 'Load album',
      component: 'AlbumPage',
    });
    throw error(500, 'Failed to load album');
  }
};
