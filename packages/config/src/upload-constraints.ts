/**
 * Upload configuration and constraints
 */

/**
 * Upload configuration types
 */

export type ExpirationKey = 'forever' | '1hour' | '1day' | '1week' | '1month' | '1year';

export type LicenseKey =
  | 'none'
  | 'all-rights-reserved'
  | 'cc0'
  | 'pd'
  | 'cc-by'
  | 'cc-by-sa'
  | 'cc-by-nc'
  | 'cc-by-nc-sa'
  | 'cc-by-nd'
  | 'cc-by-nc-nd'
  | 'mit'
  | 'apache-2.0'
  | 'gpl-3.0';

export type VisibilityKey = 'public' | 'private' | 'unlisted';

/**
 * File size and upload limits
 */

/** Maximum file size in bytes (100MB) */
export const MAX_FILE_SIZE = 100 * 1024 * 1024;

/** Maximum filename length */
export const MAX_FILENAME_LEN = 128;

/** Maximum tags per image */
export const MAX_TAGS_PER_IMAGE = 20;

/** Maximum tag length */
export const MAX_TAG_LENGTH = 50;

/** Maximum album slug length */
export const MAX_ALBUM_SLUG_LENGTH = 50;

/** Maximum album title length */
export const MAX_ALBUM_TITLE_LENGTH = 100;

/** Maximum album description length */
export const MAX_ALBUM_DESCRIPTION_LENGTH = 500;

/** Maximum alt text length */
export const MAX_ALT_TEXT_LENGTH = 500;

/** Maximum owner slug length */
export const MAX_OWNER_SLUG_LENGTH = 50;

/** Maximum image title length */
export const MAX_IMAGE_TITLE_LENGTH = 255;

/** Maximum image description length */
export const MAX_IMAGE_DESCRIPTION_LENGTH = 5000;

/** Maximum tag description length */
export const MAX_TAG_DESCRIPTION_LENGTH = 200;

/** Maximum image title truncation length (for generated titles) */
export const MAX_IMAGE_TITLE_TRUNCATION = 128;

/**
 * Validation patterns
 */

/** Allowed characters for slugs */
export const SLUG_PATTERN = /^[a-z0-9-_]+$/;

/** Allowed characters for owner slugs */
export const OWNER_SLUG_PATTERN = /^[a-z0-9-_]+$/;

/** Allowed characters for filenames */
export const FILENAME_PATTERN = /^[a-zA-Z0-9-_. ]+$/;

/**
 * ID generation
 */

/** Short ID length (for image short URLs) */
export const SHORT_ID_LENGTH = 6;

/**
 * Upload limits
 */

/** Maximum number of files that can be uploaded at once */
export const MAX_FILES = 100;

/** Maximum number of files to import from URLs in one operation */
export const MAX_BULK_IMPORT = 20;

/** Allowed file types for image uploads */
export const ALLOWED_FILE_TYPES = ['image/*'] as const;

/** Accepted image MIME types */
export const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
  'image/heic',
  'image/heif',
] as const;

export type AcceptedImageType = (typeof ACCEPTED_IMAGE_TYPES)[number];

/**
 * Albums
 */

/** Default album for images without an album */
export const DEFAULT_ALBUM = 'images';

/**
 * Image processing defaults
 */

/** Thumbnail dimensions for preview generation */
export const THUMBNAIL_CONFIG = {
  width: 256,
  height: 192,
} as const;

/** Whether to strip EXIF metadata from images by default */
export const DEFAULT_STRIP_METADATA = true;

/** Whether to preserve file extensions in filenames by default */
export const DEFAULT_PRESERVE_EXTENSION = true;

/**
 * Upload option defaults
 */

/** Default expiration */
export const DEFAULT_EXPIRATION: ExpirationKey = 'forever';

/** Currently disabled/locked expiration option */
export const LOCKED_EXPIRATION: ExpirationKey = 'forever';

/** Default license key */
export const DEFAULT_LICENSE: LicenseKey = 'none';

/** Default visibility */
export const DEFAULT_VISIBILITY: VisibilityKey = 'public';

/** Currently disabled/locked visibility option */
export const LOCKED_VISIBILITY: VisibilityKey = 'public';

/** Whether private images are allowed on this instance */
export const ALLOW_PRIVATE_IMAGES = true;

/**
 * NSFW configuration
 */

/** Whether NSFW content is allowed on this instance */
export const NSFW_ALLOWED = false;

/** Default NSFW value for uploads */
export const DEFAULT_NSFW = false;

/**
 * Expiration durations (for API date calculations)
 */

export interface Expiration {
  key: ExpirationKey;
  /** Duration in milliseconds (null for forever) */
  duration: number | null;
}

/** Expiration durations for calculating expiration dates */
export const EXPIRATION_OPTIONS: readonly Expiration[] = [
  { key: 'forever', duration: null },
  { key: '1hour', duration: 1 * 60 * 60 * 1000 },
  { key: '1day', duration: 24 * 60 * 60 * 1000 },
  { key: '1week', duration: 7 * 24 * 60 * 60 * 1000 },
  { key: '1month', duration: 30 * 24 * 60 * 60 * 1000 },
  { key: '1year', duration: 365 * 24 * 60 * 60 * 1000 },
] as const;
