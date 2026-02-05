/**
 * Validates image responses from CDN.
 * Uses Sharp to inspect actual image properties.
 */

import sharp from 'sharp';
import { getMimeType } from './image-generator.js';

/**
 * Validates image buffer against expected properties.
 * @param {Buffer} buffer - Image buffer to validate
 * @param {Object} expected - Expected properties
 * @param {string} expected.format - Expected format (png, jpeg, webp, avif)
 * @param {number} expected.width - Expected width (optional)
 * @param {number} expected.height - Expected height (optional)
 * @param {number} tolerance - Dimension tolerance percentage (default 5%)
 * @returns {Promise<{valid: boolean, actual: Object, errors: string[]}>}
 */
export async function validateImage(buffer, expected, tolerance = 5) {
  const errors = [];

  try {
    const image = sharp(buffer);
    const metadata = await image.metadata();

    const actual = {
      format: metadata.format,
      width: metadata.width,
      height: metadata.height,
      size: buffer.length,
    };

    // Validate format
    if (expected.format) {
      const expectedFormat = expected.format.toLowerCase();
      // Normalize jpeg/jpg
      let actualFormat = metadata.format === 'jpeg' ? 'jpg' : metadata.format;
      let normalizedExpected = expectedFormat === 'jpeg' ? 'jpg' : expectedFormat;

      // HEIF is the container format for AVIF - treat them as equivalent
      // Cloudflare Image Resizing may return image/heif when AVIF is requested
      if (actualFormat === 'heif') actualFormat = 'avif';
      if (normalizedExpected === 'heif') normalizedExpected = 'avif';

      if (actualFormat !== normalizedExpected) {
        errors.push(`Format mismatch: expected ${expectedFormat}, got ${metadata.format}`);
      }
    }

    // Validate dimensions if provided
    if (expected.width !== undefined) {
      const tolerancePixels = Math.ceil(expected.width * (tolerance / 100));
      const minWidth = expected.width - tolerancePixels;
      const maxWidth = expected.width + tolerancePixels;

      if (metadata.width < minWidth || metadata.width > maxWidth) {
        errors.push(`Width out of tolerance: expected ${expected.width}±${tolerancePixels}px, got ${metadata.width}px`);
      }
    }

    if (expected.height !== undefined) {
      const tolerancePixels = Math.ceil(expected.height * (tolerance / 100));
      const minHeight = expected.height - tolerancePixels;
      const maxHeight = expected.height + tolerancePixels;

      if (metadata.height < minHeight || metadata.height > maxHeight) {
        errors.push(`Height out of tolerance: expected ${expected.height}±${tolerancePixels}px, got ${metadata.height}px`);
      }
    }

    // Validate aspect ratio if both dimensions expected
    if (expected.width && expected.height) {
      const expectedRatio = expected.width / expected.height;
      const actualRatio = metadata.width / metadata.height;
      const ratioDiff = Math.abs(expectedRatio - actualRatio);

      if (ratioDiff > 0.01) {
        errors.push(`Aspect ratio mismatch: expected ${expectedRatio.toFixed(2)}, got ${actualRatio.toFixed(2)}`);
      }
    }

    return {
      valid: errors.length === 0,
      actual,
      errors,
    };
  } catch (err) {
    return {
      valid: false,
      actual: { error: err.message },
      errors: [`Failed to parse image: ${err.message}`],
    };
  }
}

/**
 * Validates HTTP response headers for image serving.
 */
export function validateImageHeaders(headers, expected) {
  const errors = [];

  // Validate Content-Type
  if (expected.contentType) {
    const actualContentType = headers['content-type'];
    if (!actualContentType || !actualContentType.includes(expected.contentType)) {
      errors.push(`Content-Type mismatch: expected ${expected.contentType}, got ${actualContentType}`);
    }
  }

  // Validate Cache-Control
  if (expected.cacheControl) {
    const actualCacheControl = headers['cache-control'];
    if (!actualCacheControl || !actualCacheControl.includes(expected.cacheControl)) {
      errors.push(`Cache-Control mismatch: expected to include "${expected.cacheControl}", got ${actualCacheControl}`);
    }
  }

  // Validate X-Variant-Status
  if (expected.variantStatus) {
    const actualStatus = headers['x-variant-status'];
    if (actualStatus !== expected.variantStatus) {
      errors.push(`X-Variant-Status mismatch: expected ${expected.variantStatus}, got ${actualStatus}`);
    }
  }

  // Validate CORS
  const accessControl = headers['access-control-allow-origin'];
  if (accessControl !== '*') {
    errors.push(`Access-Control-Allow-Origin should be *, got ${accessControl}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Gets expected dimensions for a preset variant.
 */
export function getPresetDimensions(preset, originalWidth, originalHeight) {
  const aspectRatio = originalWidth / originalHeight;

  const presets = {
    w128: { maxWidth: 128 },
    w256: { maxWidth: 256 },
    w512: { maxWidth: 512 },
    w1024: { maxWidth: 1024 },
    w1536: { maxWidth: 1536 },
    w2048: { maxWidth: 2048 },
    thumb: { width: 128, height: 128 },
    'og-image': { width: 1200, height: 630 },
    original: { width: originalWidth, height: originalHeight },
  };

  const config = presets[preset];
  if (!config) {
    return null;
  }

  // For fixed dimensions (thumb, og-image)
  if (config.width && config.height) {
    return { width: config.width, height: config.height };
  }

  // For max-width scaling
  if (config.maxWidth) {
    // Don't upscale
    if (originalWidth <= config.maxWidth) {
      return { width: originalWidth, height: originalHeight };
    }

    return {
      width: config.maxWidth,
      height: Math.round(config.maxWidth / aspectRatio),
    };
  }

  return null;
}

/**
 * Validates that an image matches a specific variant preset.
 */
export async function validateVariant(buffer, preset, originalWidth, originalHeight) {
  const expectedDims = getPresetDimensions(preset, originalWidth, originalHeight);

  if (!expectedDims) {
    return {
      valid: false,
      actual: {},
      errors: [`Unknown preset: ${preset}`],
    };
  }

  return validateImage(buffer, expectedDims, 5);
}
