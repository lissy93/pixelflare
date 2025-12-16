/**
 * Profile API
 *
 * User profile operations for public profile settings
 */

import type { ProfileResource, UpdateProfileRequest } from '@pixflare/shared/types';
import { apiRequest } from '../request';

export async function getProfile(fetch?: typeof globalThis.fetch): Promise<ProfileResource> {
  return apiRequest('/v1/profile', { errorContext: 'Get user profile', fetch });
}

export async function updateProfile(
  profile: UpdateProfileRequest,
  fetch?: typeof globalThis.fetch
): Promise<ProfileResource> {
  return apiRequest('/v1/profile', {
    method: 'PATCH',
    body: JSON.stringify(profile),
    errorContext: 'Update user profile',
    fetch,
  });
}
