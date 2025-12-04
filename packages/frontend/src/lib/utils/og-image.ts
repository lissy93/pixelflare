/**
 * Open Graph Image Utility
 *
 * Generates OG image URLs for dynamic pages
 * Falls back to default image when context unavailable
 */

import { DEFAULT_OG_IMAGE } from '$lib/config/page-metadata';

export interface OgImageContext {
  /** Direct image URL (for image detail pages) */
  imageUrl?: string;
  /** Album images (for album pages - uses first image) */
  albumImages?: Array<{ urls?: { default: string } }>;
  /** Tag images (for tag pages - uses first image) */
  tagImages?: Array<{ urls?: { default: string } }>;
}

/**
 * Generate OG image URL based on context
 * Returns actual image URLs for image pages, first image for collections, or default
 */
export function getOgImageUrl(context?: OgImageContext): string {
  if (!context) {
    return DEFAULT_OG_IMAGE;
  }

  // Image detail page: use actual image (with variant for performance)
  if (context.imageUrl) {
    // Use og-image variant if available, otherwise use original
    const url = context.imageUrl;
    // If URL already has a variant, use as-is
    if (url.includes('/w') || url.includes('/thumb') || url.includes('/og-image')) {
      return url;
    }
    // Append og-image variant for better OG performance
    return `${url}/og-image`;
  }

  // Album page: use first image from album
  if (context.albumImages && context.albumImages.length > 0) {
    const firstImage = context.albumImages[0];
    if (firstImage?.urls?.default) {
      return `${firstImage.urls.default}/og-image`;
    }
  }

  // Tag page: use first image with tag
  if (context.tagImages && context.tagImages.length > 0) {
    const firstImage = context.tagImages[0];
    if (firstImage?.urls?.default) {
      return `${firstImage.urls.default}/og-image`;
    }
  }

  // Fallback to default
  return DEFAULT_OG_IMAGE;
}

/**
 * Get absolute URL for OG image (required by Open Graph spec)
 * OG images must be absolute URLs with protocol
 */
export function getAbsoluteOgImageUrl(relativeUrl: string, baseUrl: string): string {
  // Already absolute
  if (relativeUrl.startsWith('http://') || relativeUrl.startsWith('https://')) {
    return relativeUrl;
  }

  // Relative path - make absolute
  const base = baseUrl.replace(/\/$/, ''); // Remove trailing slash
  const path = relativeUrl.startsWith('/') ? relativeUrl : `/${relativeUrl}`;
  return `${base}${path}`;
}
