/**
 * Download utilities for images
 */
import JSZip from 'jszip';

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
