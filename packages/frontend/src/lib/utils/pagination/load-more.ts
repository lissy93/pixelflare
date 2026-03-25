import type { ImageResource, PaginatedResponse } from '$shared/types';
import { MAX_ITEMS_IN_MEMORY, enforceMemoryLimit, isApproachingLimit } from './memory';
import { mergeDeduped } from '$lib/utils/array-utils';
import { handleError } from '$lib/utils/errors';
import toast from '$lib/components/ui/Toast';
import { t, m } from '$lib/utils/language';

/**
 * Fetches the next page of images, merges with current list, and enforces memory limits
 * Returns the new array/state, and the caller is responsible for updating reactive variables
 *
 * By default, loading stops at the memory limit (hard stop)
 * Unles `sliding = true`, then oldest images are removed, and loading new pics continues
 */
export async function loadMoreImages(
  currentImages: ImageResource[],
  fetchPage: () => Promise<PaginatedResponse<ImageResource>>,
  component: string,
  sliding = false
): Promise<{ images: ImageResource[]; nextCursor: string | null }> {
  if (isApproachingLimit(currentImages.length)) {
    toast.warn(t(m.images_maxImagesLoaded, { count: MAX_ITEMS_IN_MEMORY }));
  }

  // Stop if we hit the limit (unless sliding mode)
  if (!sliding && currentImages.length >= MAX_ITEMS_IN_MEMORY) {
    return { images: currentImages, nextCursor: null };
  }

  try {
    const response = await fetchPage();

    const merged = mergeDeduped(currentImages, response.data, (img) => img.id);
    const { items: limitedImages, limitReached } = enforceMemoryLimit(merged);

    if (limitReached && !sliding) {
      toast.warn(t(m.images_displayingLastImages, { count: MAX_ITEMS_IN_MEMORY }));
    }

    return {
      images: limitedImages,
      nextCursor: limitReached && !sliding ? null : response.next_cursor,
    };
  } catch (err) {
    handleError(err, {
      operation: 'Load more images',
      component,
      toast: 'Failed to load more images',
    });
    throw err;
  }
}
