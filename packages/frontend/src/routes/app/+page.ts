import { listImages } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
  try {
    const response = await listImages({ limit: 12 });
    return {
      images: response.data
    };
  } catch (error) {
    handleError(error, { operation: 'Load recent images', component: 'HomePage' });
    return {
      images: []
    };
  }
};
