/**
 * Pixelflare CDN - Image Variant Generation
 *
 * Functions for generating and transforming image variants using Cloudflare Image Resizing.
 * @see https://developers.cloudflare.com/images/transform-images/transform-via-workers/
 */

import type { RequestInitCfProperties } from '@cloudflare/workers-types';
import type {
  VariantPreset,
  ImageTransformOptions,
  CustomTransformParams,
  UrlSafeImageFormat,
} from '@pixflare/config';
import {
  getVariantTransform,
  customParamsToImageTransformOptions,
  mapToCloudflareFormat,
} from '@pixflare/config';

/**
 * Build Cloudflare fetch options for image transformation from preset
 * @param variant - The variant preset to apply
 * @param format - Optional output format override (e.g., 'webp', 'avif', 'jpg')
 */
export function buildCfImageOptions(
  variant: VariantPreset,
  format?: UrlSafeImageFormat | null
): { image: ImageTransformOptions } {
  const transformOptions = getVariantTransform(variant);

  // If format is specified, map to Cloudflare format and override
  if (format) {
    const cfFormat = mapToCloudflareFormat(format);
    return {
      image: {
        ...transformOptions,
        format: cfFormat as ImageTransformOptions['format'],
      },
    };
  }

  return { image: transformOptions };
}

/**
 * Build Cloudflare fetch options for custom image transformation
 */
export function buildCustomCfImageOptions(params: CustomTransformParams): {
  image: ImageTransformOptions;
} {
  return { image: customParamsToImageTransformOptions(params) };
}

/**
 * Transform image using Cloudflare Workers Image Resizing
 *
 * Since CF Image Resizing needs fetching from a URL NOT from raw bytes, the image must be accessible
 * @param imageUrl - URL of the original image (must be accessible to Cloudflare)
 * @param variant - The variant preset to apply
 * @returns Transformed image response
 */
export async function transformImageFromUrl(
  imageUrl: string,
  variant: VariantPreset
): Promise<Response> {
  const cfOptions = buildCfImageOptions(variant);
  const response = await fetch(imageUrl, {
    cf: cfOptions as RequestInitCfProperties,
  });

  return response;
}

/**
 * Check if variant should be generated for content type
 * Some formats (like SVG) are vector and don't need rasterization
 */
export function shouldGenerateVariant(contentType: string, _variant: VariantPreset): boolean {
  if (contentType === 'image/svg+xml') {
    return false;
  }

  return true;
}

/**
 * Get the expected content type for transformed image
 * When format is 'auto', Cloudflare negotiates based on Accept header
 */
export function getTransformedContentType(
  originalContentType: string,
  acceptHeader?: string
): string {
  if (acceptHeader?.includes('image/avif')) {
    return 'image/avif';
  }
  if (acceptHeader?.includes('image/webp')) {
    return 'image/webp';
  }
  return originalContentType;
}

/**
 * Check if requested format matches the image's content type
 * Handles MIME type variations and AVIF/HEIF equivalence
 */
export function formatMatches(
  contentType: string | null,
  requestedFormat: UrlSafeImageFormat
): boolean {
  if (!contentType) return false;

  const normalized = contentType.toLowerCase().trim();

  // Format mapping with all MIME type variations
  const formatMap: Record<string, string[]> = {
    jpeg: ['image/jpeg', 'image/jpg'],
    jpg: ['image/jpeg', 'image/jpg'],
    png: ['image/png'],
    webp: ['image/webp'],
    // HEIF is the container format for AVIF - treat as equivalent
    avif: ['image/avif', 'image/heif'],
    gif: ['image/gif'],
  };

  const allowedTypes = formatMap[requestedFormat] || [];
  return allowedTypes.includes(normalized);
}

/**
 * Determine if CF Image Resizing transformation can be skipped
 * Skips when transformation would be a no-op (same size, same format, no effects)
 */
export function shouldSkipTransformation(
  originalWidth: number | null,
  originalHeight: number | null,
  originalContentType: string | null,
  requestedFormat: UrlSafeImageFormat | null,
  transformOptions: ImageTransformOptions
): boolean {
  // Cannot optimize if dimensions unknown - proceed with transformation
  if (!originalWidth || !originalHeight) {
    return false;
  }

  // Never skip for cover/crop fit modes - these always need cropping/gravity
  if (transformOptions.fit === 'cover' || transformOptions.fit === 'crop') {
    return false;
  }

  // Never skip if effects are specified
  if (
    transformOptions.blur ||
    transformOptions.sharpen ||
    transformOptions.brightness ||
    transformOptions.contrast ||
    transformOptions.gamma ||
    transformOptions.rotate ||
    transformOptions.flip ||
    transformOptions.background ||
    transformOptions.trim
  ) {
    return false;
  }

  // Check dimension requirements based on fit mode
  const hasWidthReq = transformOptions.width !== undefined;
  const hasHeightReq = transformOptions.height !== undefined;

  if (transformOptions.fit === 'scale-down' || !transformOptions.fit) {
    // scale-down never upscales - if original is smaller, CF returns original
    if (hasWidthReq && originalWidth > transformOptions.width!) {
      // Original is larger - transformation needed
      return false;
    }
    if (hasHeightReq && originalHeight > transformOptions.height!) {
      // Original is larger - transformation needed
      return false;
    }

    // Original is same size or smaller - check format
    if (requestedFormat) {
      // Format conversion requested - only skip if format matches
      return formatMatches(originalContentType, requestedFormat);
    }

    // No format conversion, dimensions don't need change
    return true;
  }

  // For other fit modes (contain, pad, squeeze), transformation is complex
  // Better to let CF handle it
  return false;
}
