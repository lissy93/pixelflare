/**
 * Storage and CDN configuration
 * Note: Cache-Control headers moved to ./headers.ts
 */

// Re-export cache control headers for backwards compatibility
export {
  CACHE_CONTROL_IMMUTABLE,
  CACHE_CONTROL_PRIVATE,
  CACHE_CONTROL_VARIANT_PENDING,
} from './headers.js';

/** Default expiration time for presigned upload URLs in seconds (1 hour) */
export const PRESIGNED_URL_EXPIRATION_SECONDS = 3600;
