import { listTags } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
  try {
    const response = await listTags();
    return {
      tags: response.data
    };
  } catch (error) {
    handleError(error, { operation: 'Load tags', component: 'TagsPage' });
    return {
      tags: []
    };
  }
};
