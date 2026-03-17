import { listFavourites } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { PAGINATION } from '@pixflare/config';
import { SSR_ENABLED } from '$lib/config/ssr';
import type { PageLoad } from './$types';

export const ssr = SSR_ENABLED;

export const load: PageLoad = async ({ fetch, parent }) => {
  const parentData = await parent();
  const sessionToken =
    'sessionToken' in parentData ? (parentData.sessionToken as string | undefined) : undefined;

  try {
    const response = await listFavourites(
      { limit: PAGINATION.DEFAULT_LIMIT },
      fetch,
      sessionToken
    );
    return {
      images: response.data,
      nextCursor: response.next_cursor ?? null,
    };
  } catch (error) {
    handleError(error, { operation: 'Load favourites', component: 'FavouritesPage' });
    return {
      images: [],
      nextCursor: null,
    };
  }
};
