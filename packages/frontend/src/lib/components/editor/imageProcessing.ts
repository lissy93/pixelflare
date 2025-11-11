import { Image } from 'image-js';

/**
 * Rotates an image by the specified degrees
 */
export function rotateImage(image: Image, degrees: number): Image {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return image.rotate(degrees as any); // image-js type issue with RotateAngle
}

/**
 * Flips an image horizontally or vertically
 */
export function flipImage(image: Image, axis: 'horizontal' | 'vertical'): Image {
  return image.flip({ axis });
}

/**
 * Resizes an image to specific dimensions
 */
export function resizeImage(image: Image, width: number, height: number): Image {
  return image.resize({
    width: Math.round(width),
    height: Math.round(height),
  });
}

/**
 * Resizes an image by percentage
 */
export function resizeByPercentage(image: Image, percentage: number): Image {
  const newWidth = Math.round(image.width * (percentage / 100));
  const newHeight = Math.round(image.height * (percentage / 100));
  return resizeImage(image, newWidth, newHeight);
}

/**
 * Resizes an image to a square dimension
 */
export function resizeToSquare(image: Image, size: number): Image {
  return resizeImage(image, size, size);
}

/**
 * Applies quick filter to an image
 */
export function applyQuickFilter(
  image: Image,
  type: 'grayscale' | 'invert' | 'contrast' | 'edges' | 'threshold'
): Image {
  switch (type) {
    case 'grayscale':
      return image.grey();

    case 'invert':
      return image.invert();

    case 'contrast':
      return image.increaseContrast({ uniform: true });

    case 'edges': {
      // Edge detection returns a Mask, convert it back to an image
      const mask = image.cannyEdgeDetector();
      const filtered = Image.createFrom(mask, { colorModel: 'GREY' });
      for (let i = 0; i < mask.size; i++) {
        const value = mask.getBitByIndex(i) ? 255 : 0;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        filtered.setValueByIndex(i, 0, value as any);
      }
      return filtered;
    }

    case 'threshold': {
      // Threshold creates pure black & white (binary)
      const greyImg = image.colorModel === 'GREY' ? image : image.grey();
      const thresholdMask = greyImg.threshold({ algorithm: 'otsu' });
      const filtered = Image.createFrom(thresholdMask, { colorModel: 'GREY' });
      for (let i = 0; i < thresholdMask.size; i++) {
        const value = thresholdMask.getBitByIndex(i) ? 255 : 0;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        filtered.setValueByIndex(i, 0, value as any);
      }
      return filtered;
    }
  }
}

/**
 * Crops an image to specified bounds
 */
export function cropImage(
  image: Image,
  x: number,
  y: number,
  width: number,
  height: number
): Image {
  return image.crop({
    origin: { row: y, column: x },
    width,
    height,
  });
}
