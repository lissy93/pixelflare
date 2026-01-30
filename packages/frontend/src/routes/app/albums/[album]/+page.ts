import type { PageLoad } from './$types';
import type { AlbumResource } from '$shared/types';
import { listImages, listAlbums } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { PAGINATION } from '@pixflare/config';
import { SSR_ENABLED } from '$lib/config/ssr';
import { error } from '@sveltejs/kit';

// SSR configuration based on auth mode (auto-detects or uses VITE_DISABLE_SSR override)
export const ssr = SSR_ENABLED;

export const load: PageLoad = async ({ params, fetch, parent }) => {
  const parentData = await parent();
  const sessionToken =
    'sessionToken' in parentData ? (parentData.sessionToken as string | undefined) : undefined;

  try {
    const albumSlug = params.album;

    // Fetch album details and images
    const [albumsRes, imagesRes] = await Promise.all([
      listAlbums(fetch, sessionToken),
      listImages({ album: albumSlug, limit: PAGINATION.DEFAULT_LIMIT }, fetch, sessionToken),
    ]);

    // Find the specific album
    const album = albumsRes.data.find((a) => a.album === albumSlug);

    if (!album) {
      throw error(404, `Album "${albumSlug}" not found`);
    }

    return {
      album,
      images: imagesRes.data,
      nextCursor: imagesRes.next_cursor ?? null,
    };
  } catch (err: unknown) {
    // Allow 404 errors to pass through (show error page)
    if ((err as { status?: number }).status === 404) {
      throw err;
    }

    // For other errors, return empty data to avoid 500 errors
    handleError(err, {
      operation: 'Load album',
      component: 'AlbumPage',
    });
    return {
      album: {
        album: params.album,
        slug: params.album,
        title: params.album,
        description: null,
        count: 0,
        permission: 'private',
        created_at: '',
        updated_at: '',
      } as AlbumResource,
      images: [],
      nextCursor: null,
    };
  }
};
