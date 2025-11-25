import { listImages } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { PAGINATION } from '@pixflare/config';
import type { PageLoad } from './$types';

// Disable SSR - requires client-side auth
export const ssr = false;

export const load: PageLoad = async ({ params, fetch }) => {
  try {
    const response = await listImages({ tag: params.tag, limit: PAGINATION.DEFAULT_LIMIT }, fetch);
    return {
      tag: params.tag,
      images: response.data,
      nextCursor: response.next_cursor,
    };
  } catch (error) {
    handleError(error, { operation: 'Load images', component: 'TagDetailPage', tag: params.tag });
    return {
      tag: params.tag,
      images: [],
      nextCursor: null,
    };
  }
};
