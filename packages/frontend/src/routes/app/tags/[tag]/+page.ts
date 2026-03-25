import { listImages } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { PAGINATION } from '@pixflare/config';
import { SSR_ENABLED } from '$lib/config/ssr';
import type { PageLoad } from './$types';

// SSR configuration based on auth mode (auto-detects or uses VITE_DISABLE_SSR override)
export const ssr = SSR_ENABLED;

export const load: PageLoad = async ({ params, fetch, parent }) => {
  const parentData = await parent();
  const sessionToken =
    'sessionToken' in parentData ? (parentData.sessionToken as string | undefined) : undefined;

  try {
    const response = await listImages(
      { tag: params.tag, limit: PAGINATION.DEFAULT_LIMIT },
      fetch,
      sessionToken
    );
    return {
      tag: params.tag,
      images: response.data,
      nextCursor: response.next_cursor,
    };
  } catch (error) {
    // NEVER throw - return empty data to avoid 500 errors
    handleError(error, {
      operation: 'Load images',
      component: 'TagDetailPage',
      meta: { tag: params.tag },
    });
    return {
      tag: params.tag,
      images: [],
      nextCursor: null,
    };
  }
};
