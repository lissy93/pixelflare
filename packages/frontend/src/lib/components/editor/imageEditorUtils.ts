import { encode, type Image } from 'image-js';

/**
 * Creates a data URL from an image-js Image object
 */
export async function createDataUrl(img: Image): Promise<string> {
  const encoded = encode(img, { format: 'png' });
  const blob = new Blob([encoded as BlobPart], { type: 'image/png' });
  return URL.createObjectURL(blob);
}

/**
 * Detects and normalizes image format from file type
 */
export function detectImageFormat(fileType: string): 'image/jpeg' | 'image/png' | 'image/webp' {
  if (fileType === 'image/png' || fileType === 'image/jpeg' || fileType === 'image/webp') {
    return fileType as 'image/jpeg' | 'image/png' | 'image/webp';
  }
  return 'image/jpeg'; // default fallback
}

/**
 * Formats aspect ratio for display
 */
export function formatAspectRatio(ratio: number | null): string {
  if (ratio === null) return 'Free';
  if (ratio === 1) return '1:1';
  if (ratio === 16 / 9) return '16:9';
  if (ratio === 4 / 3) return '4:3';
  return ratio.toFixed(2);
}

/**
 * Validates crop dimensions against image bounds
 */
export function validateCropBounds(
  cropX: number,
  cropY: number,
  cropWidth: number,
  cropHeight: number,
  imgWidth: number,
  imgHeight: number
): { x: number; y: number; width: number; height: number } {
  const x = Math.max(0, Math.min(cropX, imgWidth - 1));
  const y = Math.max(0, Math.min(cropY, imgHeight - 1));
  const w = Math.max(1, Math.min(cropWidth, imgWidth - x));
  const h = Math.max(1, Math.min(cropHeight, imgHeight - y));

  return { x, y, width: w, height: h };
}
