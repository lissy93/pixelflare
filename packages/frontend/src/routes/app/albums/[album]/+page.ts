import type { PageLoad } from './$types';
import { listImages, getAlbum } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { PAGINATION } from '@pixflare/config';
import { SSR_ENABLED } from '$lib/config/ssr';
import { error } from '@sveltejs/kit';

export const ssr = SSR_ENABLED;

export const load: PageLoad = async ({ params, fetch, parent }) => {
  const parentData = await parent();
  const sessionToken =
    'sessionToken' in parentData ? (parentData.sessionToken as string | undefined) : undefined;

  try {
    const albumSlug = params.album;

    const [album, imagesRes] = await Promise.all([
      getAlbum(albumSlug, fetch),
      listImages({ album: albumSlug, limit: PAGINATION.DEFAULT_LIMIT }, fetch, sessionToken),
    ]);

    if (!album) {
      throw error(404, `Album "${albumSlug}" not found`);
    }

    return {
      album,
      images: imagesRes.data,
      nextCursor: imagesRes.next_cursor ?? null,
    };
  } catch (err: unknown) {
    if ((err as { status?: number }).status === 404) throw err;

    handleError(err, { operation: 'Load album', component: 'AlbumPage' });
    return {
      album: {
        album: params.album,
        title: params.album,
        description: null,
        count: 0,
        permission: 'private' as const,
        created_at: '',
        updated_at: '',
      },
      images: [],
      nextCursor: null,
    };
  }
};
