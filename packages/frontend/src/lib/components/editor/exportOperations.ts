import { Image } from 'image-js';
import type { OutputFormat } from './imageEditorTypes';

/**
 * Exports an image-js Image to a Blob with specified format and quality
 */
export async function exportImageAsBlob(
  image: Image,
  format: OutputFormat,
  quality: number
): Promise<Blob> {
  // Create a canvas to convert the image with format and quality control
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }

  // Convert image-js image to RGBA if needed (ImageData requires RGBA)
  let rgbaImage = image;
  if (image.colorModel !== 'RGBA') {
    rgbaImage = image.convertColor('RGBA');
  }

  // Get image data and draw to canvas
  const imageData = new ImageData(
    // @ts-expect-error - data property is private but needed for canvas conversion
    new Uint8ClampedArray(rgbaImage.data as unknown as ArrayBuffer),
    rgbaImage.width,
    rgbaImage.height
  );
  ctx.putImageData(imageData, 0, 0);

  // Convert canvas to blob with selected format and quality
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to create blob'));
        }
      },
      format,
      // Quality only applies to JPEG and WebP, ignored for PNG
      format === 'image/png' ? undefined : quality
    );
  });

  return blob;
}
