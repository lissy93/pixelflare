/**
 * Pagination configuration
 */

export const PAGINATION = {
  DEFAULT_LIMIT: 10, // Default page size for image listings
  MAX_LIMIT: 200, // Maximum page size allowed
  MIN_LIMIT: 10, // Minimum page size
} as const;

/**
 * Standalone exports for convenience
 */
export const DEFAULT_PAGE_LIMIT = PAGINATION.DEFAULT_LIMIT;
export const MAX_PAGE_LIMIT = PAGINATION.MAX_LIMIT;
