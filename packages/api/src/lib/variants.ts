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
 * IMPORTANT: Cloudflare Image Resizing requires fetching from a URL, not from raw bytes.
 * The image must be accessible via a URL that Cloudflare can fetch.
 *
 * @param imageUrl - URL of the original image (must be accessible to Cloudflare)
 * @param variant - The variant preset to apply
 * @returns Transformed image response
 */
export async function transformImageFromUrl(
  imageUrl: string,
  variant: VariantPreset
): Promise<Response> {
  const cfOptions = buildCfImageOptions(variant);

  // Cloudflare Image Resizing via fetch
  // Type assertion needed because our ImageTransformOptions is more comprehensive
  // than Cloudflare's RequestInitCfProperties type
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
  // Don't generate variants for SVG (it's vector, serves at any size)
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
  // If Accept header supports modern formats, Cloudflare will serve them
  if (acceptHeader?.includes('image/avif')) {
    return 'image/avif';
  }
  if (acceptHeader?.includes('image/webp')) {
    return 'image/webp';
  }

  // Fall back to original format (Cloudflare preserves if no better option)
  return originalContentType;
}
