/**
 * Download utilities for images
 */
import JSZip from 'jszip';
import { listImages, generateImageToken } from '$lib/api/client';
import { PAGINATION } from '@pixflare/config';
import type { ImageResource } from '$shared/types';

const BATCH_SIZE = 100; // Process images in batches to prevent memory issues

// Map MIME types to file extensions
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'image/bmp': '.bmp',
  'image/tiff': '.tiff',
  'image/avif': '.avif',
};

/**
 * Ensure filename has an extension based on blob MIME type
 */
function ensureExtension(filename: string, blob: Blob): string {
  // Check if filename already has an extension
  if (/\.[a-z0-9]+$/i.test(filename)) {
    return filename;
  }

  // Get extension from MIME type
  const ext = MIME_TO_EXT[blob.type] || '.jpg'; // Default to .jpg
  return `${filename}${ext}`;
}

/**
 * Download a single image
 */
export async function downloadImage(url: string, filename: string): Promise<void> {
  const response = await fetch(url);
  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(blobUrl);
}

/**
 * Download multiple images as a ZIP file
 */
export async function downloadImagesAsZip(
  images: Array<{ url: string; filename: string }>,
  zipFilename: string
): Promise<void> {
  const zip = new JSZip();

  // Fetch all images in parallel
  const fetchPromises = images.map(async ({ url, filename }) => {
    const response = await fetch(url);
    const blob = await response.blob();
    return { filename, blob };
  });

  const results = await Promise.all(fetchPromises);

  // Add all blobs to the zip
  for (const { filename, blob } of results) {
    zip.file(filename, blob);
  }

  // Generate the zip file
  const zipBlob = await zip.generateAsync({ type: 'blob' });

  // Download the zip
  const blobUrl = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = zipFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(blobUrl);
}

/**
 * Download all images from an album as a ZIP file with progress tracking
 */
export async function downloadAlbumAsZip(
  albumSlug: string,
  albumName: string,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const zip = new JSZip();
  const allImages: ImageResource[] = [];
  let cursor: string | null = null;

  // Fetch all images from the album using pagination
  do {
    const response = await listImages({
      album: albumSlug,
      limit: PAGINATION.MAX_LIMIT,
      cursor: cursor || undefined,
    });

    allImages.push(...response.data);
    cursor = response.next_cursor;
  } while (cursor);

  const totalImages = allImages.length;

  // Process images in batches to prevent memory issues
  for (let i = 0; i < allImages.length; i += BATCH_SIZE) {
    const batch = allImages.slice(i, i + BATCH_SIZE);

    // Fetch images in parallel within the batch
    const fetchPromises = batch.map(async (image) => {
      let url = image.urls.default;
      const filename = image.filename;

      // For encrypted images, generate an access token
      if (image.status.is_encrypted) {
        const tokenResponse = await generateImageToken(image.id);
        url = tokenResponse.url;
      }

      const response = await fetch(url);
      const blob = await response.blob();
      return { filename, blob };
    });

    const results = await Promise.all(fetchPromises);

    // Add blobs to the zip
    for (const { filename, blob } of results) {
      const filenameWithExt = ensureExtension(filename, blob);
      zip.file(filenameWithExt, blob);
    }

    // Report progress
    const processed = Math.min(i + BATCH_SIZE, totalImages);
    onProgress?.(processed, totalImages);
  }

  // Generate the zip file
  const zipBlob = await zip.generateAsync({ type: 'blob' });

  // Download the zip
  const blobUrl = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = `${albumName}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(blobUrl);
}
