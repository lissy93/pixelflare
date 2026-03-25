/**
 * Public profile page - Load function
 * Fetches public profile, albums, and images for unauthenticated viewing
 */

import { error } from '@sveltejs/kit';
import { handleWarn } from '$lib/utils/errors';
import { getPublicProfile, listPublicAlbums, listPublicImages } from '$lib/api/client';
import { PAGINATION } from '@pixflare/config';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
  // Check if we're on a custom domain with injected username
  const customDomainUsername =
    typeof window !== 'undefined'
      ? (window as { __CUSTOM_DOMAIN_USERNAME__?: string }).__CUSTOM_DOMAIN_USERNAME__
      : undefined;
  const owner = customDomainUsername || params.user;

  try {
    const [profile, albumsResponse, imagesResponse] = await Promise.all([
      getPublicProfile(owner, fetch),
      listPublicAlbums(owner, { limit: PAGINATION.DEFAULT_LIMIT }, fetch),
      listPublicImages(owner, { limit: PAGINATION.DEFAULT_LIMIT }, fetch),
    ]);

    return {
      profile,
      albums: albumsResponse.data,
      images: imagesResponse.data,
    };
  } catch (err) {
    handleWarn(err, { operation: 'Load public profile', component: 'PublicProfilePage' });
    throw error(404, 'User not found');
  }
};
