/**
 * PixelFlare CDN - URL Builders
 *
 * Helpers to construct CDN and API URLs consistently across packages.
 */

import type { VariantPreset } from '@pixflare/config';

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
 * Build R2 key for original image
 */
export function buildR2Key(owner: string, album: string, filename: string): string {
  return `${owner}/${album}/${filename}`;
}

/**
 * Build R2 key for variant image
 */
export function buildR2VariantKey(
  owner: string,
  album: string,
  filename: string,
  variant: VariantPreset
): string {
  const baseFilename = stripExtension(filename);
  const ext = getExtension(filename) || 'jpg'; // Default to jpg if no extension
  return `${owner}/${album}/${baseFilename}/__variants/${variant}.${ext}`;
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
