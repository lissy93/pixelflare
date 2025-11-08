import { listImages } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
  try {
    const response = await listImages({ tag: params.tag }, fetch);
    return {
      tag: params.tag,
      images: response.data
    };
  } catch (error) {
    handleError(error, { operation: 'Load images', component: 'TagDetailPage', tag: params.tag });
    return {
      tag: params.tag,
      images: []
    };
  }
};
