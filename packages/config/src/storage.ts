/**
 * Storage and CDN configuration
 */

/** Cache control header for immutable resources (images, variants) */
export const CACHE_CONTROL_IMMUTABLE = 'public, max-age=31536000, immutable';

/** Cache control header for private/sensitive resources */
export const CACHE_CONTROL_PRIVATE = 'private, no-store';

/** Cache control header for variant generation (shorter cache while pending) */
export const CACHE_CONTROL_VARIANT_PENDING = 'public, max-age=3600';

/** Default expiration time for presigned upload URLs in seconds (1 hour) */
export const PRESIGNED_URL_EXPIRATION_SECONDS = 3600;
