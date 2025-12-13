/**
 * Settings API
 *
 * User settings operations for appearance, accessibility, and upload defaults
 */

import type { UserSettingsResponse, UpdateUserSettingsRequest } from '@pixflare/shared/types';
import { apiRequest } from '../request';

export async function getUserSettings(
  fetch?: typeof globalThis.fetch
): Promise<UserSettingsResponse> {
  return apiRequest('/v1/settings', { errorContext: 'Get user settings', fetch });
}

export async function updateUserSettings(
  settings: UpdateUserSettingsRequest,
  fetch?: typeof globalThis.fetch
): Promise<UserSettingsResponse> {
  return apiRequest('/v1/settings', {
    method: 'PATCH',
    body: JSON.stringify(settings),
    errorContext: 'Update user settings',
    fetch,
  });
}
