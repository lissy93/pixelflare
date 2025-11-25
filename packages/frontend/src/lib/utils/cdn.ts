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
 * 1. VITE_CDN_PUBLIC_HOST env var
 * 2. Development default (localhost:8787)
 * 3. Current window location (for production without env var)
 *
 * Ensures the result always includes protocol (http:// or https://)
 */
export function getCdnHost(): string {
  // Try environment variable first
  let host = import.meta.env.VITE_CDN_PUBLIC_HOST;

  if (!host) {
    // Development fallback
    if (import.meta.env.DEV) {
      const devPort = import.meta.env.VITE_API_PORT || '8787';
      host = `http://localhost:${devPort}`;
    }
    // Production fallback - use current window location
    else if (typeof window !== 'undefined') {
      host = `${window.location.protocol}//${window.location.host}`;
    }
    // SSR fallback
    else {
      return '';
    }
  }

  // Ensure protocol is present
  if (host && !host.startsWith('http://') && !host.startsWith('https://')) {
    // Add protocol based on environment
    const protocol = import.meta.env.DEV ? 'http://' : 'https://';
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
  const variantPath = variant ? `/${variant}` : '';
  return `${host}/${owner}/${album}/${filename}${variantPath}`;
}

/**
 * Get image URL from ImageResource with optional variant
 *
 * Falls back to building URL if not available in resource
 *
 * @param image - ImageResource object
 * @param variant - Optional variant name ('thumbnail', 'w400', etc.)
 * @returns Full CDN URL for the image
 */
export function getImageUrl(image: ImageResource, variant?: string): string {
  // If image has URLs object, try to use it
  if (image.urls) {
    // Check variants first
    if (variant && image.urls.variants?.[variant]) {
      return image.urls.variants[variant];
    }
    // Check top-level variant (like 'original')
    if (variant === 'original' && image.urls.original) {
      return image.urls.original;
    }
    // Fallback to default
    if (image.urls.default) {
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


