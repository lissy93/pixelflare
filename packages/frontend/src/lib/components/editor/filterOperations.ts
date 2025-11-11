import { Image } from 'image-js';
import type { FilterType, PixelAlgorithm } from './imageEditorTypes';

/**
 * Applies parametric filter to an image
 */
export function applyParametricFilter(
  image: Image,
  filterType: FilterType,
  params: {
    blurSigma?: number;
    pixelSize?: number;
    pixelAlgorithm?: PixelAlgorithm;
    denoiseRadius?: number;
  }
): Image {
  switch (filterType) {
    case 'blur':
      return image.gaussianBlur({ sigma: params.blurSigma || 3 });

    case 'pixelate':
      return image.pixelate({
        cellSize: params.pixelSize || 10,
        algorithm: params.pixelAlgorithm || 'mean',
      });

    case 'denoise':
      return image.medianFilter({
        cellSize: params.denoiseRadius || 3,
        borderType: 'reflect101',
      });
  }
}

/**
 * Applies adjustments to an image
 */
export function applyAdjustments(
  image: Image,
  params: {
    brightness: number;
    contrastAmount: number;
    gamma: number;
    sharpenAmount: number;
    blurAmount: number;
  }
): Image {
  let adjusted: Image = image;

  // Apply brightness
  if (params.brightness !== 0) {
    const brightnessValue = params.brightness * 2.55; // Convert -100/100 to -255/255
    adjusted = adjusted.level({
      outputMin: Math.max(0, brightnessValue),
      outputMax: Math.min(adjusted.maxValue, adjusted.maxValue + brightnessValue),
    });
  }

  // Apply contrast
  if (params.contrastAmount !== 0) {
    // Map -50 to 50 into input range compression/expansion
    const factor = 1 + params.contrastAmount / 100;
    const mid = adjusted.maxValue / 2;
    const inputMin = mid - mid * factor;
    const inputMax = mid + mid * factor;
    adjusted = adjusted.level({
      inputMin: Math.max(0, inputMin),
      inputMax: Math.min(adjusted.maxValue, inputMax),
    });
  }

  // Apply gamma
  if (params.gamma !== 1) {
    adjusted = adjusted.level({ gamma: params.gamma });
  }

  // Apply sharpen
  if (params.sharpenAmount > 0) {
    // Sharpen kernel scaled by amount
    const center = 1 + params.sharpenAmount * 0.8;
    const edge = -params.sharpenAmount * 0.2;
    const kernel = [
      [0, edge, 0],
      [edge, center, edge],
      [0, edge, 0],
    ];
    adjusted = adjusted.directConvolution(kernel, { normalize: false });
  }

  // Apply blur
  if (params.blurAmount > 0) {
    adjusted = adjusted.gaussianBlur({ sigma: params.blurAmount });
  }

  return adjusted;
}
