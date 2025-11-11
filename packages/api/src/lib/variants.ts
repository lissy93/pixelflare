/**
 * PixelFlare CDN - Image Variant Generation
 *
 * Functions for generating and transforming image variants using Cloudflare Images API.
 */

import type { VariantPreset } from '@pixflare/config';
import { VARIANT_CONFIG } from '@pixflare/config';

/**
 * Transform image using Cloudflare Workers Image API
 * Note: Currently a placeholder that returns original image
 * TODO: Implement actual image transformation using Cloudflare Images API
 */
export function transformImage(
  originalImage: ArrayBuffer,
  _variant: VariantPreset,
  _contentType: string
): ArrayBuffer {
  // For now, return original image
  // In production, you would use @cloudflare/workers-types ImageTransformer
  // or Cloudflare Images service to actually transform the image

  // Example using fetch with cf.image options:
  /*
  const response = await fetch(imageUrl, {
    cf: {
      image: {
        width: config.width,
        height: config.height,
        fit: config.fit,
        format: 'auto',
      },
    },
  });
  return await response.arrayBuffer();
  */

  // For now, just return the original
  return originalImage;
}

/**
 * Get image transformation options for Cloudflare
 */
export function getTransformOptions(variant: VariantPreset): {
  width?: number;
  height?: number;
  fit?: string;
  format?: string;
} {
  // eslint-disable-next-line security/detect-object-injection -- Safe: variant is validated VariantPreset type
  const config = VARIANT_CONFIG[variant];

  return {
    width: config.width,
    height: config.height,
    fit: config.fit,
    format: 'auto',
  };
}

/**
 * Check if variant should be generated for content type
 */
export function shouldGenerateVariant(contentType: string, _variant: VariantPreset): boolean {
  // Don't generate variants for SVG (it's vector)
  if (contentType === 'image/svg+xml') {
    return false;
  }

  return true;
}
