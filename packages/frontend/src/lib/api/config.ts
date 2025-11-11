/**
 * API Configuration
 * Shared for all client requests/operations
 */

/** Base URL for API requests */
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';

/** Default timeout for API requests (12 seconds) */
export const DEFAULT_TIMEOUT = 12000;

/** Default headers for API requests */
export const DEFAULT_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
} as const;
