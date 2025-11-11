import { listAlbums } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
  try {
    const response = await listAlbums(fetch);
    return {
      albums: response.data,
    };
  } catch (error) {
    handleError(error, { operation: 'Load albums page' });
    return {
      albums: [],
    };
  }
};
