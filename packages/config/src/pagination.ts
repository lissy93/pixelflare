/**
 * Pagination configuration for displaying image listings
 * Used by both frontend and API.
 * Applies, to images, albums, tags, search results, analytics, etc.
 * You can adjust these, but to allow users to fetch more per page at once,
 * but that will also consume more usage, and can impact performance
 */

export const PAGINATION_OPTIONS = [5, 10, 25, 50, 100] as const;
export type PaginationOption = (typeof PAGINATION_OPTIONS)[number];

export const PAGINATION = {
  DEFAULT_LIMIT: 10, // Default page size
  MAX_LIMIT: 200, // Maximum page size allowed
  MIN_LIMIT: 5, // Minimum page size (UI)
  OPTIONS: PAGINATION_OPTIONS, // Available options (just for UI)
} as const;
