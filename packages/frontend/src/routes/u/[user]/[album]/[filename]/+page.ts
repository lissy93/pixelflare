/**
 * Public image view page - Load function
 * Fetches a single public image and album context for navigation
 */

import { error } from '@sveltejs/kit';
import { handleWarn } from '$lib/utils/errors';
import { getPublicImage, getPublicProfile } from '$lib/api/client';
import type { PageLoad } from './$types';
import type { ImageResource } from '@pixflare/shared';

interface ImageWithNav extends ImageResource {
  prev_image?: Pick<ImageResource, 'filename' | 'urls'>;
  next_image?: Pick<ImageResource, 'filename' | 'urls'>;
}

export const load: PageLoad = async ({ params, fetch }) => {
  const owner = params.user;
  const albumSlug = params.album;
  const filename = params.filename;

  try {
    const [result, profile] = await Promise.all([
      getPublicImage(owner, albumSlug, filename, fetch),
      getPublicProfile(owner, fetch),
    ]);

    const { image, album } = result;
    const imageWithNav = image as ImageWithNav;

    return {
      image,
      album,
      profile,
      owner,
      prevImage: imageWithNav.prev_image || null,
      nextImage: imageWithNav.next_image || null,
    };
  } catch (err) {
    handleWarn(err, { operation: 'Load public image', component: 'PublicImagePage' });
    throw error(404, 'Image not found');
  }
};
