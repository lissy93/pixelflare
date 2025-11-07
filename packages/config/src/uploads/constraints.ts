/**
 * Upload configuration constants
 */

/** Maximum file size in bytes (100MB) */
export const MAX_FILE_SIZE = 100 * 1024 * 1024;

/** Maximum number of files that can be uploaded at once */
export const MAX_FILES = 100;

/** Maximum number of files to import from URLs in one operation */
export const MAX_BULK_IMPORT = 20;

/** Allowed file types for image uploads */
export const ALLOWED_FILE_TYPES = ['image/*'] as const;

/** Thumbnail dimensions for preview generation */
export const THUMBNAIL_CONFIG = {
  width: 256,
  height: 192,
} as const;

/** Whether to strip EXIF metadata from images by default */
export const DEFAULT_STRIP_METADATA = true;

/** Whether to preserve file extensions in filenames by default */
export const DEFAULT_PRESERVE_EXTENSION = true;
