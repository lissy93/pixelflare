/**
 * MIME Type Constants
 * Centralized MIME type definitions used across the application
 */

// ============================================================================
// Image MIME Types
// ============================================================================

/** JPEG image format */
export const MIME_IMAGE_JPEG = 'image/jpeg';

/** PNG image format */
export const MIME_IMAGE_PNG = 'image/png';

/** WebP image format */
export const MIME_IMAGE_WEBP = 'image/webp';

/** AVIF image format */
export const MIME_IMAGE_AVIF = 'image/avif';

/** GIF image format (animated or static) */
export const MIME_IMAGE_GIF = 'image/gif';

/** SVG vector image format */
export const MIME_IMAGE_SVG = 'image/svg+xml';

/** HEIC image format (Apple) */
export const MIME_IMAGE_HEIC = 'image/heic';

/** HEIF image format */
export const MIME_IMAGE_HEIF = 'image/heif';

// ============================================================================
// Application MIME Types
// ============================================================================

/** JSON content type */
export const MIME_APPLICATION_JSON = 'application/json';

/** Generic binary data fallback */
export const MIME_APPLICATION_OCTET_STREAM = 'application/octet-stream';

/** Form data (multipart uploads) */
export const MIME_MULTIPART_FORM_DATA = 'multipart/form-data';

/** URL-encoded form data */
export const MIME_APPLICATION_FORM_URLENCODED = 'application/x-www-form-urlencoded';

// ============================================================================
// Default MIME Types
// ============================================================================

/** Default image MIME type when content type is unknown */
export const DEFAULT_IMAGE_MIME_TYPE = MIME_IMAGE_JPEG;

/** Default fallback MIME type for any unknown file */
export const DEFAULT_MIME_TYPE = MIME_APPLICATION_OCTET_STREAM;
