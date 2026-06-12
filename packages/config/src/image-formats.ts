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
 * Note: PNG is included for recognition but not for conversion (see CONVERTIBLE_IMAGE_FORMATS)
 */
export const VALID_IMAGE_FORMATS = ['webp', 'avif', 'png', 'jpg', 'jpeg'] as const;

/**
 * Type representing safe image formats for URL-based conversion
 * This is a subset of the ImageFormat type from image-transforms.ts
 */
export type UrlSafeImageFormat = (typeof VALID_IMAGE_FORMATS)[number];

/**
 * Formats that Cloudflare Image Resizing supports as OUTPUT formats for conversion
 *
 * IMPORTANT: PNG is NOT supported by Cloudflare Image Resizing as an output format
 * for format conversion. CF will silently fall back to JPEG when PNG is requested.
 *
 * PNG can only be served when:
 * - The source image is already PNG (no conversion needed)
 * - The image is cached in PNG format from upload
 *
 * AVIF has size limitations:
 * - Hard limit: 1,200px on longest dimension (1,600px when explicitly requesting format=avif)
 * - Soft limit: 640px during high system load
 * - Falls back to WebP or JPEG if image is too large or encoding is too slow
 *
 * Reference: https://developers.cloudflare.com/images/transform-images/
 * Supported output formats: JPEG, WebP, AVIF (PNG not listed for conversion)
 */
export const CONVERTIBLE_IMAGE_FORMATS = ['webp', 'avif', 'jpg', 'jpeg'] as const;

/**
 * Cloudflare Image Resizing size limits for AVIF encoding
 * AVIF encoding is significantly slower than other formats, so CF imposes size limits
 *
 * Reference: https://developers.cloudflare.com/images/transform-images/
 */
export const AVIF_SIZE_LIMITS = {
  /** Hard limit when format=avif is explicitly requested */
  EXPLICIT_REQUEST_MAX: 1600,
  /** Standard hard limit for auto format negotiation */
  STANDARD_MAX: 1200,
  /** Soft limit during high system load (best effort, may fall back) */
  HIGH_LOAD_MAX: 640,
} as const;

/**
 * Type representing formats that can be used as conversion targets
 */
export type ConvertibleImageFormat = (typeof CONVERTIBLE_IMAGE_FORMATS)[number];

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
 * Check if a format can be used as a conversion target
 * (i.e., supported by Cloudflare Image Resizing as output format)
 */
export function isConvertibleFormat(format: UrlSafeImageFormat): format is ConvertibleImageFormat {
  return CONVERTIBLE_IMAGE_FORMATS.includes(format as ConvertibleImageFormat);
}

/**
 * Check if AVIF conversion is likely to succeed for given image dimensions
 *
 * AVIF encoding is slow, so Cloudflare falls back to WebP/JPEG for large images.
 * This function checks if the image size is within CF's documented limits.
 *
 * @param width - Image width in pixels
 * @param height - Image height in pixels
 * @param explicitRequest - Whether format=avif was explicitly requested (allows larger size)
 * @returns true if AVIF conversion should work, false if fallback is expected
 */
export function canConvertToAvif(
  width: number,
  height: number,
  explicitRequest: boolean = false
): boolean {
  const longestDimension = Math.max(width, height);
  const limit = explicitRequest
    ? AVIF_SIZE_LIMITS.EXPLICIT_REQUEST_MAX
    : AVIF_SIZE_LIMITS.STANDARD_MAX;
  return longestDimension <= limit;
}

/**
 * Get the expected fallback format when AVIF conversion fails
 * CF falls back to WebP or JPEG depending on the situation
 */
export function getAvifFallbackFormat(): 'webp' | 'jpeg' {
  // CF typically prefers WebP as fallback, then JPEG
  return 'webp';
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
    case 'image/gif':
      return 'gif';
    default:
      return null;
  }
}
