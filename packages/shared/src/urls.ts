/**
 * Pixelflare CDN - URL Builders
 *
 * Helpers to construct CDN and API URLs consistently across packages.
 */

import type { VariantPreset, UrlSafeImageFormat } from '@pixflare/config';
import { isValidImageFormat, getExtensionFromMimeType } from '@pixflare/config';

// Re-export for convenience
export type { UrlSafeImageFormat as ImageFormat } from '@pixflare/config';

/**
 * Build CDN URL for an image variant
 */
export function buildCdnUrl(
  cdnHost: string,
  owner: string,
  album: string,
  filename: string,
  variant?: VariantPreset
): string {
  // Use http:// for localhost, https:// otherwise
  const protocol =
    cdnHost.includes('localhost') || cdnHost.startsWith('127.0.0.1') ? 'http://' : 'https://';
  const path = `/${owner}/${album}/${filename}`;

  if (variant) {
    return `${protocol}${cdnHost}${path}/${variant}`;
  }

  return `${protocol}${cdnHost}${path}`;
}

/**
 * Build CDN short URL using image ID
 */
export function buildShortUrl(cdnHost: string, imageId: string, variant?: VariantPreset): string {
  const protocol =
    cdnHost.includes('localhost') || cdnHost.startsWith('127.0.0.1') ? 'http://' : 'https://';
  const path = variant ? `/${imageId}/${variant}` : `/${imageId}`;
  return `${protocol}${cdnHost}${path}`;
}

/**
 * Sanitize path component to prevent path traversal attacks
 */
function sanitizePathComponent(component: string, componentName: string): string {
  if (!component || typeof component !== 'string') {
    throw new Error(`Invalid ${componentName}: must be a non-empty string`);
  }

  // Check for path traversal sequences
  if (component.includes('..') || component.includes('\x00') || component.includes('\n')) {
    throw new Error(`Invalid ${componentName}: contains forbidden characters`);
  }

  // Remove leading/trailing slashes
  const sanitized = component.replace(/^\/+|\/+$/g, '');

  if (!sanitized) {
    throw new Error(`Invalid ${componentName}: cannot be empty after sanitization`);
  }

  return sanitized;
}

/**
 * Build R2 key for original image
 * Validates inputs to prevent path traversal attacks
 */
export function buildR2Key(owner: string, album: string, filename: string): string {
  const sanitizedOwner = sanitizePathComponent(owner, 'owner');
  const sanitizedAlbum = sanitizePathComponent(album, 'album');
  const sanitizedFilename = sanitizePathComponent(filename, 'filename');

  return `${sanitizedOwner}/${sanitizedAlbum}/${sanitizedFilename}`;
}

/**
 * Build R2 key prefix for an image's variants directory
 * Keyed by full filename so photo.jpg and photo.png never share variants
 */
export function buildR2VariantPrefix(owner: string, album: string, filename: string): string {
  return `${buildR2Key(owner, album, filename)}/__variants/`;
}

/**
 * Build R2 key for variant image
 *
 * @param owner - Owner slug
 * @param album - Album slug
 * @param filename - Image filename (from database, not URL)
 * @param variant - Variant preset (e.g., 'w1024', 'thumbnail')
 * @param format - Optional format override (e.g., 'webp', 'avif')
 * @param contentType - Optional content type for fallback extension derivation
 * @returns R2 key in format: owner/album/filename/__variants/variant.ext
 */
export function buildR2VariantKey(
  owner: string,
  album: string,
  filename: string,
  variant: VariantPreset,
  format?: UrlSafeImageFormat | null,
  contentType?: string | null
): string {
  // Determine extension: requested format > filename extension > content type > default
  let ext = format || getExtension(filename);

  if (!ext && contentType) {
    ext = getExtensionFromMimeType(contentType);
  }

  // Final fallback to jpeg (consistent with normalizeImageFormat)
  ext = ext || 'jpeg';

  return `${buildR2VariantPrefix(owner, album, filename)}${variant}.${ext}`;
}

/**
 * Build API URL for an endpoint
 */
export function buildApiUrl(apiHost: string, path: string): string {
  const protocol =
    apiHost.includes('localhost') || apiHost.startsWith('127.0.0.1') ? 'http://' : 'https://';
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${protocol}${apiHost}${normalizedPath}`;
}

/**
 * Parse CDN path to extract owner, album, filename, and variant
 */
export function parseCdnPath(pathname: string): {
  owner: string | null;
  album: string | null;
  filename: string | null;
  variant: string | null;
  isShortId: boolean;
  shortId: string | null;
} {
  // Remove leading slash
  const parts = pathname.replace(/^\//, '').split('/');

  // Short ID format: /i/{id} or /i/{id}/{variant}
  if (parts[0] === 'i' && parts.length >= 2 && parts.length <= 3 && parts[1].length === 6) {
    return {
      owner: null,
      album: null,
      filename: null,
      variant: parts[2] || null,
      isShortId: true,
      shortId: parts[1],
    };
  }

  // Legacy short ID format (custom domains): /{id} or /{id}/{variant}
  if ((parts.length === 1 || parts.length === 2) && parts[0].length === 6) {
    return {
      owner: null,
      album: null,
      filename: null,
      variant: parts[1] || null,
      isShortId: true,
      shortId: parts[0],
    };
  }

  // Full format: /{owner}/{album}/{filename} or /{owner}/{album}/{filename}/{variant}
  if (parts.length >= 3) {
    return {
      owner: parts[0],
      album: parts[1],
      filename: parts[2],
      variant: parts[3] || null,
      isShortId: false,
      shortId: null,
    };
  }

  return {
    owner: null,
    album: null,
    filename: null,
    variant: null,
    isShortId: false,
    shortId: null,
  };
}

/**
 * Strip file extension from filename
 */
export function stripExtension(filename: string): string {
  const lastDotIndex = filename.lastIndexOf('.');
  if (lastDotIndex === -1) {
    return filename;
  }
  return filename.substring(0, lastDotIndex);
}

/**
 * Get file extension from filename (without the dot)
 */
export function getExtension(filename: string): string | null {
  const lastDotIndex = filename.lastIndexOf('.');
  if (lastDotIndex === -1 || lastDotIndex === filename.length - 1) {
    return null;
  }
  return filename.substring(lastDotIndex + 1).toLowerCase();
}

/**
 * Normalize owner slug (lowercase, alphanumeric + hyphens/underscores)
 */
export function normalizeOwnerSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Normalize album/tag slug
 */
export function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Generate unique filename with suffix if collision exists
 */
export function generateUniqueFilename(baseFilename: string, existingFilenames: string[]): string {
  const ext = getExtension(baseFilename);
  const nameWithoutExt = stripExtension(baseFilename);

  let candidate = baseFilename;
  let suffix = 2;

  while (existingFilenames.includes(candidate)) {
    candidate = ext ? `${nameWithoutExt}-${suffix}.${ext}` : `${nameWithoutExt}-${suffix}`;
    suffix++;
  }

  return candidate;
}

/**
 * Extract requested format from filename
 *
 * Examples:
 * - "sunset.png.webp" -> { baseFilename: "sunset.png", requestedFormat: "webp" }
 * - "sunset.webp" (stored as "sunset") -> { baseFilename: "sunset", requestedFormat: "webp" }
 * - "sunset.webp" (stored as "sunset.png") -> { baseFilename: "sunset.png", requestedFormat: "webp" }
 * - "sunset.png" -> { baseFilename: "sunset.png", requestedFormat: null }
 * - "sunset" -> { baseFilename: "sunset", requestedFormat: null }
 * - "sunset.txt.webp" -> { baseFilename: "sunset.txt", requestedFormat: "webp" }
 *
 * @param requestedFilename The filename from the URL request
 * @returns Object with base filename and requested format (null if none or invalid)
 */
export function extractRequestedFormat(requestedFilename: string): {
  baseFilename: string;
  requestedFormat: UrlSafeImageFormat | null;
} {
  const ext = getExtension(requestedFilename);

  // No extension at all
  if (!ext) {
    return { baseFilename: requestedFilename, requestedFormat: null };
  }

  // Check if the extension is a valid image format
  if (isValidImageFormat(ext)) {
    // Strip this extension and check if there's still a filename
    const withoutFormat = stripExtension(requestedFilename);

    // If stripping the format leaves us with nothing, it's the actual filename
    if (!withoutFormat) {
      return { baseFilename: requestedFilename, requestedFormat: null };
    }

    // This could be a format request
    return {
      baseFilename: withoutFormat,
      requestedFormat: ext,
    };
  }

  // Extension is not a valid format, so it's part of the filename
  return { baseFilename: requestedFilename, requestedFormat: null };
}
