/**
 * Image Format Configuration
 * Defines valid image formats for URL-based conversion and format handling
 */

/**
 * Valid image format extensions for URL-based conversion
 * These are the ONLY formats allowed via URL extension changes
 *
 * Note: This is separate from IMAGE_FORMATS (from image-transforms.ts) which includes
 * formats like 'json', 'svg' that should NOT be accessible via URL manipulation
 *
 * IMPORTANT: This is intentionally a strict subset for security
 * - VALID_IMAGE_FORMATS (URL whitelist): Formats safe for URL-based conversion
 * - IMAGE_FORMATS (Cloudflare API): All formats Cloudflare Images API supports
 * The URL whitelist prevents json/svg injection attacks
 *
 * Note: GIF is excluded because Cloudflare Image Resizing doesn't support GIF output format
 */
export const VALID_IMAGE_FORMATS = ['webp', 'avif', 'png', 'jpg', 'jpeg'] as const;

/**
 * Type representing safe image formats for URL-based conversion
 * This is a subset of the ImageFormat type from image-transforms.ts
 */
export type UrlSafeImageFormat = (typeof VALID_IMAGE_FORMATS)[number];

/**
 * MIME type mappings for URL-safe image formats
 */
export const IMAGE_FORMAT_MIME_TYPES: Record<UrlSafeImageFormat, string> = {
  webp: 'image/webp',
  avif: 'image/avif',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
};

/**
 * Check if a string is a valid URL-safe image format extension
 */
export function isValidImageFormat(ext: string): ext is UrlSafeImageFormat {
  return VALID_IMAGE_FORMATS.includes(ext.toLowerCase() as UrlSafeImageFormat);
}

/**
 * Get MIME type for a given URL-safe image format
 */
export function getContentTypeForFormat(format: UrlSafeImageFormat): string {
  return IMAGE_FORMAT_MIME_TYPES[format];
}

/**
 * Normalize user input format to canonical UrlSafeImageFormat
 *
 * Handles common variations in user input:
 * - Case normalization (JPG → jpg)
 * - Alias normalization (jpg → jpeg)
 *
 * @param input - Raw format string from user (URL param, query param, etc.)
 * @returns Normalized UrlSafeImageFormat or null if invalid
 *
 * @example
 * normalizeImageFormat('JPG') // 'jpeg'
 * normalizeImageFormat('jpg') // 'jpeg'
 * normalizeImageFormat('webp') // 'webp'
 * normalizeImageFormat('invalid') // null
 */
export function normalizeImageFormat(input: string): UrlSafeImageFormat | null {
  // Guard against excessively long inputs (DoS protection)
  if (input.length > 20) {
    return null;
  }

  // Normalize to lowercase
  const normalized = input.toLowerCase().trim();

  // Validate against whitelist
  if (!isValidImageFormat(normalized)) {
    return null;
  }

  // Normalize jpg → jpeg for consistency
  // Both 'jpg' and 'jpeg' are in VALID_IMAGE_FORMATS, but we prefer 'jpeg' internally
  if (normalized === 'jpg') {
    return 'jpeg';
  }

  return normalized as UrlSafeImageFormat;
}

/**
 * Map URL-safe format to Cloudflare Images API format
 *
 * Cloudflare expects specific format values that differ slightly from URL extensions.
 * For example: URL '.jpg' → Cloudflare 'jpeg'
 *
 * @param format - URL-safe format from user request
 * @returns Cloudflare API format string
 */
export function mapToCloudflareFormat(format: UrlSafeImageFormat): string {
  // Map 'jpg' to 'jpeg' for Cloudflare compatibility
  if (format === 'jpg' || format === 'jpeg') {
    return 'jpeg';
  }
  // All other formats match exactly
  return format;
}

/**
 * Get file extension from MIME type
 *
 * Maps standard image MIME types to URL-safe file extensions.
 * Used for variant key generation when no format is explicitly requested.
 *
 * @param mimeType - Image MIME type (e.g., 'image/png', 'image/jpeg')
 * @returns File extension without dot (e.g., 'png', 'jpg') or null if unknown
 */
export function getExtensionFromMimeType(mimeType: string): string | null {
  const normalized = mimeType.toLowerCase().trim();

  switch (normalized) {
    case 'image/webp':
      return 'webp';
    case 'image/avif':
      return 'avif';
    case 'image/png':
      return 'png';
    case 'image/jpeg':
    case 'image/jpg':
      return 'jpeg'; // Consistent with normalizeImageFormat
    default:
      return null;
  }
}
