/**
 * CDN URL Utilities
 *
 * Provides consistent CDN host and image URL generation across the application.
 * Handles dev vs prod environments and provides robust fallbacks.
 */

import type { ImageResource } from '@pixflare/shared/types';

/**
 * Get CDN host from environment with fallbacks
 *
 * Priority:
 * 1. VITE_API_URL env var
 * 2. Development mode: localhost with dev port
 * 3. Production: empty string (uses absolute paths)
 *
 * Ensures the result always includes protocol (http:// or https://)
 */
export function getCdnHost(): string {
  // Try environment variable first
  let host = import.meta.env.VITE_API_URL;

  if (!host) {
    // Development mode: use localhost
    if (import.meta.env.MODE === 'development') {
      const devPort = import.meta.env.VITE_API_PORT || '8787';
      host = `http://localhost:${devPort}`;
    }
    // Production: use absolute paths (empty string prefix)
    else {
      return '';
    }
  }

  // Ensure protocol is present
  if (host && !host.startsWith('http://') && !host.startsWith('https://')) {
    // Add protocol based on environment
    const protocol = import.meta.env.MODE === 'development' ? 'http://' : 'https://';
    host = `${protocol}${host}`;
  }

  return host;
}

/**
 * Build image URL from components
 *
 * @param owner - Image owner/user ID
 * @param album - Album slug
 * @param filename - Image filename
 * @param variant - Optional variant (e.g., 'thumbnail', 'w800', etc.)
 * @returns Full CDN URL for the image
 */
export function buildImageUrl(
  owner: string,
  album: string,
  filename: string,
  variant?: string
): string {
  const host = getCdnHost();
  const variantPath = variant && variant !== 'custom' ? `/${variant}` : '';
  return `${host}/${owner}/${album}/${filename}${variantPath}`;
}

/**
 * Get image URL from ImageResource with optional variant (if exists)
 * Note that in this function, we don't generate a variant if it don't yet exist
 * Instead, we just falls back to the original/full URL
 *
 * @param image - ImageResource object
 * @param variant - Optional variant name ('thumbnail', 'w400', etc.)
 * @returns Full CDN URL for the image
 */
export function getImageUrl(image: ImageResource, variant?: string): string {
  if (image.urls) {
    // If image has urls object, we'll try use it
    if (variant && image.urls.variants?.[variant]) {
      return image.urls.variants[variant];
    }
    if (variant === 'original' && image.urls.original) {
      // Checks top-level variant
      return image.urls.original;
    }
    if (image.urls.default) {
      // Fallback to default URL
      return image.urls.default;
    }
  }

  // Fallback to building URL from components
  return buildImageUrl(image.owner, image.album, image.filename, variant);
}

/**
 * Get thumbnail URL for an image
 * Convenience wrapper for common use case
 */
export function getThumbnailUrl(image: ImageResource): string {
  return getImageUrl(image, 'thumbnail');
}
