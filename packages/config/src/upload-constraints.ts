/**
 * Config options for the upload options (and constraints and limits).
 * Used by frontend (for client-validation) and the API (for server-validation)
 */

/**
 * Expiration options.
 */
export type ExpirationKey = 'forever' | '1hour' | '1day' | '1week' | '1month' | '1year';

export interface Expiration {
  key: ExpirationKey;
  name: string;
  description: string;
  duration: number | null; // In milliseconds, null means for ever
}

export const EXPIRATION_OPTIONS: readonly Expiration[] = [
  { key: 'forever', name: 'Forever', description: 'Never expires', duration: null },
  { key: '1hour', name: '1 Hour', description: 'Expires in 1 hour', duration: 1 * 60 * 60 * 1000 },
  { key: '1day', name: '1 Day', description: 'Expires in 1 day', duration: 24 * 60 * 60 * 1000 },
  {
    key: '1week',
    name: '1 Week',
    description: 'Expires in 1 week',
    duration: 7 * 24 * 60 * 60 * 1000,
  },
  {
    key: '1month',
    name: '1 Month',
    description: 'Expires in 30 days',
    duration: 30 * 24 * 60 * 60 * 1000,
  },
  {
    key: '1year',
    name: '1 Year',
    description: 'Expires in 365 days',
    duration: 365 * 24 * 60 * 60 * 1000,
  },
] as const;

// License options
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

export const DEFAULT_LICENSE: LicenseKey = 'none';

/**
 * Visibility options
 */

export type VisibilityKey = 'public' | 'private' | 'unlisted';

export const DEFAULT_VISIBILITY: VisibilityKey = 'unlisted';

export const LOCKED_VISIBILITY: VisibilityKey = 'public';

/**
 * NSFW configuration
 * On some instances (like the public one that I run), I don't want to allow
 * for explicit/NSFW content to be uploaded.
 * Currently we just rely on user selecting NSFW flag to distinguish such content
 */
export const NSFW_ALLOWED = false; // Configure if NSFW allowed

export const DEFAULT_NSFW = false; // Default NSFW checkbox value

/**
 * File size and upload limits
 */

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // Max file size in bytes

export const MAX_FILENAME_LEN = 128; // Max filename in char lan

export const MAX_TAGS_PER_IMAGE = 20;

export const MAX_TAG_LENGTH = 50;

export const MAX_ALBUM_SLUG_LENGTH = 50;

export const MAX_ALBUM_TITLE_LENGTH = 100;

export const MAX_ALBUM_DESCRIPTION_LENGTH = 500;

export const MAX_ALT_TEXT_LENGTH = 500;

export const MAX_OWNER_SLUG_LENGTH = 50;

export const MAX_IMAGE_TITLE_LENGTH = 255;

export const MAX_TAG_DESCRIPTION_LENGTH = 200;

export const MAX_COLOR_LENGTH = 20; // Palette colour name, eg "fuchsia"

export const MAX_IMAGE_TITLE_TRUNCATION = 128; // for generated titles

/**
 * Validation patterns
 */

/** Allowed characters for slugs */
export const SLUG_PATTERN = /^[a-z0-9-_]+$/; // Allow lowercase letters, numbers, hyphens, underscores

/** Allowed characters for owner slugs */
export const OWNER_SLUG_PATTERN = /^[a-z0-9-_]+$/; // Allow lowercase letters, numbers, hyphens, underscores

/** Allowed characters for filenames */
export const FILENAME_PATTERN = /^[a-zA-Z0-9-_. ]+$/; // Allow letters, numbers, hyphens, underscores, dots, spaces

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

/** Whether to embed license in image metadata by default */
export const DEFAULT_EMBED_LICENSE = false;

/** Maximum number of custom licenses per user */
export const MAX_CUSTOM_LICENSES = 20;

/** Maximum length for custom license name */
export const MAX_LICENSE_NAME_LENGTH = 100;

/** Maximum length for copyright notice */
export const MAX_COPYRIGHT_NOTICE_LENGTH = 500;

/** Maximum length for SPDX identifier */
export const MAX_SPDX_IDENTIFIER_LENGTH = 100;

/** Maximum length for author name */
export const MAX_AUTHOR_LENGTH = 200;

/** Whether to preserve file extensions in filenames by default */
export const DEFAULT_PRESERVE_EXTENSION = true;

/** Whether to encrypt images at rest by default */
export const DEFAULT_ENCRYPT = false;

/** Default permission for images (inherit from album by default) */
export const DEFAULT_PERMISSION = 'inherit' as const;

/**
 * Upload option defaults
 */

/** Default expiration */
export const DEFAULT_EXPIRATION: ExpirationKey = 'forever';

/** Currently disabled/locked expiration option */
export const LOCKED_EXPIRATION: ExpirationKey = 'forever';

/** Message for locked expiration */
export const LOCKED_EXPIRATION_MESSAGE =
  'Expiration time is currently set to Forever for all uploads on this instance.';
