/**
 * User Operations
 * Functions for user management and deletion
 */

import { apiRequest } from '../request';

/**
 * Bulk delete images (soft delete - move to recycle bin)
 */
export async function bulkDeleteImages(
  imageIds: string[]
): Promise<{ deleted: number; failed: string[] }> {
  return apiRequest('/v1/user/bulk-delete-images', {
    method: 'POST',
    body: JSON.stringify({ image_ids: imageIds }),
  });
}

/**
 * Delete user account permanently
 */
export async function deleteAccount(): Promise<{ success: boolean; message: string }> {
  return apiRequest('/v1/user/account', {
    method: 'DELETE',
  });
}
