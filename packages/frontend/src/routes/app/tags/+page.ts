import { listTags } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { SSR_ENABLED } from '$lib/config/ssr';
import type { PageLoad } from './$types';

// SSR configuration based on auth mode (auto-detects or uses VITE_DISABLE_SSR override)
export const ssr = SSR_ENABLED;

export const load: PageLoad = async ({ fetch, parent }) => {
  const parentData = await parent();
  const sessionToken =
    'sessionToken' in parentData ? (parentData.sessionToken as string | undefined) : undefined;

  try {
    const response = await listTags(fetch, sessionToken);
    return {
      tags: response.data,
    };
  } catch (error) {
    // NEVER throw - return empty data to avoid 500 errors
    handleError(error, { operation: 'Load tags', component: 'TagsPage' });
    return {
      tags: [],
    };
  }
};
