import type { PageLoad } from './$types';
import { listImages, listAlbums } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { error } from '@sveltejs/kit';

export const load: PageLoad = async ({ params, fetch }) => {
  try {
    const albumSlug = params.album;

    // Fetch album details and images
    const [albumsRes, imagesRes] = await Promise.all([
      listAlbums(fetch),
      listImages({ album: albumSlug, limit: 100 }, fetch)
    ]);

    // Find the specific album
    const album = albumsRes.data.find(a => a.album === albumSlug);

    if (!album) {
      throw error(404, `Album "${albumSlug}" not found`);
    }

    return {
      album,
      images: imagesRes.data
    };
  } catch (err: any) {
    if (err.status === 404) {
      throw err;
    }

    handleError(err, {
      operation: 'Load album',
      component: 'AlbumPage'
    });
    throw error(500, 'Failed to load album');
  }
};
