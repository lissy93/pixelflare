import { listImages, listTags } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
  try {
    const [imagesRes, tagsRes] = await Promise.all([
      listImages({ limit: 12 }),
      listTags()
    ]);

    return {
      images: imagesRes.data,
      tags: tagsRes.data
    };
  } catch (error) {
    handleError(error, { operation: 'Load recent images', component: 'HomePage' });
    return {
      images: [],
      tags: []
    };
  }
};
