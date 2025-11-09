/**
 * Storage and CDN configuration
 */

/** Cache control header for immutable resources (images, variants) */
export const CACHE_CONTROL_IMMUTABLE = 'public, max-age=31536000, immutable';

/** Cache control header for private/sensitive resources */
export const CACHE_CONTROL_PRIVATE = 'private, no-store';
