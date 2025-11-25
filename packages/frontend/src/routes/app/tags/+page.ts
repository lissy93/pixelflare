import { listTags } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import type { PageLoad } from './$types';

// Disable SSR - requires client-side auth
export const ssr = false;

export const load: PageLoad = async ({ fetch }) => {
  try {
    const response = await listTags(fetch);
    return {
      tags: response.data,
    };
  } catch (error) {
    handleError(error, { operation: 'Load tags', component: 'TagsPage' });
    return {
      tags: [],
    };
  }
};
