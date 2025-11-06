import { Image } from 'image-js';

/**
 * Initializes crop dimensions (70% of image centered)
 */
export function initializeCropDimensions(image: Image): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const width = Math.round(image.width * 0.7);
  const height = Math.round(image.height * 0.7);
  const x = Math.round((image.width - width) / 2);
  const y = Math.round((image.height - height) / 2);

  return { x, y, width, height };
}

/**
 * Adjusts crop dimensions to maintain aspect ratio
 */
export function adjustCropForAspectRatio(
  cropX: number,
  cropY: number,
  cropWidth: number,
  cropHeight: number,
  aspectRatio: number | null,
  imageWidth: number,
  imageHeight: number
): { width: number; height: number } {
  if (!aspectRatio) {
    return { width: cropWidth, height: cropHeight };
  }

  // Adjust height to match ratio
  let newHeight = Math.round(cropWidth / aspectRatio);

  // Ensure it fits within image bounds
  if (cropY + newHeight > imageHeight) {
    newHeight = imageHeight - cropY;
    const newWidth = Math.round(newHeight * aspectRatio);
    return { width: newWidth, height: newHeight };
  }

  return { width: cropWidth, height: newHeight };
}

/**
 * Handles crop resize logic with aspect ratio constraints
 */
export function handleCropResize(
  handle: string,
  deltaX: number,
  deltaY: number,
  initial: { x: number; y: number; width: number; height: number },
  current: { x: number; y: number; width: number; height: number },
  aspectRatio: number | null,
  imageWidth: number,
  imageHeight: number
): { x: number; y: number; width: number; height: number } {
  const result = { ...current };

  if (handle === 'move') {
    // Move the entire crop area
    result.x = Math.max(0, Math.min(initial.x + deltaX, imageWidth - current.width));
    result.y = Math.max(0, Math.min(initial.y + deltaY, imageHeight - current.height));
    return result;
  }

  // Resize based on handle direction
  if (handle.includes('e')) {
    const newWidth = Math.max(10, initial.width + deltaX);
    if (aspectRatio) {
      result.width = Math.min(newWidth, imageWidth - result.x);
      result.height = Math.round(result.width / aspectRatio);
    } else {
      result.width = Math.min(newWidth, imageWidth - result.x);
    }
  }

  if (handle.includes('w')) {
    const newWidth = Math.max(10, initial.width - deltaX);
    const newX = initial.x + deltaX;
    if (newX >= 0 && newWidth >= 10) {
      result.x = newX;
      if (aspectRatio) {
        result.width = newWidth;
        result.height = Math.round(result.width / aspectRatio);
      } else {
        result.width = newWidth;
      }
    }
  }

  if (handle.includes('s')) {
    const newHeight = Math.max(10, initial.height + deltaY);
    if (aspectRatio) {
      result.height = Math.min(newHeight, imageHeight - result.y);
      result.width = Math.round(result.height * aspectRatio);
    } else {
      result.height = Math.min(newHeight, imageHeight - result.y);
    }
  }

  if (handle.includes('n')) {
    const newHeight = Math.max(10, initial.height - deltaY);
    const newY = initial.y + deltaY;
    if (newY >= 0 && newHeight >= 10) {
      result.y = newY;
      if (aspectRatio) {
        result.height = newHeight;
        result.width = Math.round(result.height * aspectRatio);
      } else {
        result.height = newHeight;
      }
    }
  }

  return result;
}
