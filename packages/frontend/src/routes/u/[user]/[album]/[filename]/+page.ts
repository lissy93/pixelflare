/**
 * Public image view page - Load function
 * Fetches a single public image and album context for navigation
 */

import { error } from '@sveltejs/kit';
import { getPublicImage, getPublicProfile } from '$lib/api/client';
import type { PageLoad } from './$types';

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
    const imageWithNav = image as any;

    return {
      image,
      album,
      profile,
      owner,
      prevImage: imageWithNav.prev_image || null,
      nextImage: imageWithNav.next_image || null,
    };
  } catch (err) {
    console.error('Failed to load public image:', err);
    throw error(404, 'Image not found');
  }
};
