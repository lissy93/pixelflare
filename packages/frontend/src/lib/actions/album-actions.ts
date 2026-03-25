/**
 * Shared album actions
 * Reusable handlers for album operations like download, delete, etc.
 */

import { downloadAlbumAsZip } from '$lib/utils/download';
import { handleError } from '$lib/utils/errors';
import toast from '$lib/components/ui/Toast';

/**
 * Download an album as a ZIP file with progress tracking
 */
export async function downloadAlbum(
  albumSlug: string,
  albumTitle: string,
  albumCount: number
): Promise<void> {
  if (albumCount === 0) {
    toast.warn('Album is empty - nothing to download');
    return;
  }

  let toastId: number | null = null;

  try {
    // Create a loading toast that will be updated with progress
    toastId = toast.info('Preparing album download...', { duration: 0 });

    await downloadAlbumAsZip(albumSlug, albumTitle, (current: number, total: number) => {
      // Update toast with progress
      if (toastId !== null) {
        toast.dismiss(toastId);
        toastId = toast.info(`Downloading album... (${current}/${total} images)`, {
          duration: 0,
        });
      }
    });

    // Update to success toast
    if (toastId !== null) {
      toast.dismiss(toastId);
    }
    toast.success(`Album "${albumTitle}" downloaded successfully`);
  } catch (err) {
    handleError(err, {
      operation: 'Download album',
      component: 'AlbumActions',
      toast: 'Failed to download album',
    });
    if (toastId !== null) {
      toast.dismiss(toastId);
    }
  }
}
