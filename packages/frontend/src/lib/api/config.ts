/**
 * API Configuration
 * Shared for all client requests/operations
 */

import { logger } from '$lib/utils/logger';

/**
 * Get Base URL for API requests
 * - Production SSR: Uses VITE_API_URL (must be set as absolute URL)
 * - Production client: Uses relative '/api' after hydration
 * - Development: 'http://localhost:8787'
 *
 * During SSR on Cloudflare Pages, relative URLs don't work because there's no browser context.
 * Therefore, VITE_API_URL MUST be set during build to the absolute API URL.
 *
 * For local development without VITE_API_URL, it defaults to localhost.
 */
const { VITE_API_URL, VITE_DOMAIN, DEV } = import.meta.env;

/* Returns path to the API, for the frontend to make requests to */
function resolveApiBaseUrl(): string {
  // When in dev mode, just use localhost
  if (DEV) {
    return 'http://localhost:8787';
  }

  // Has specific API URL set explicitly
  if (VITE_API_URL) {
    return VITE_API_URL;
  }

  // SSR
  if (typeof window === 'undefined') {
    if (VITE_DOMAIN) {
      return `https://${VITE_DOMAIN}/api`;
    } else {
      logger.error('VITE_DOMAIN is not set. Defaulting to pixelflare.cc for API URL during SSR.');
      return `https://pixelflare.cc/api`;
    }
  }
  // Browser (production)
  return '/api';
}

export const API_BASE_URL = resolveApiBaseUrl();

/** Default timeout for API requests (12 seconds) */
export const DEFAULT_TIMEOUT = 12000;

/** Default headers for API requests */
export const DEFAULT_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
} as const;

/**
 * Mock auth configuration for local development
 * Set via VITE_MOCK_AUTH env var or localStorage
 */
export function getMockAuthHeader(): Record<string, string> {
  // Check environment variable first (format: "owner:email" or just "owner")
  const envMockAuth = import.meta.env.VITE_MOCK_AUTH;
  if (envMockAuth) {
    const [owner, email] = envMockAuth.split(':');
    return {
      'X-Mock-Auth': JSON.stringify({
        owner,
        email: email || `${owner}@mock.local`,
      }),
    };
  }

  // Check localStorage for runtime configuration
  if (typeof window !== 'undefined') {
    const storedMockAuth = localStorage.getItem('mockAuth');
    if (storedMockAuth) {
      try {
        const parsed = JSON.parse(storedMockAuth);
        if (parsed.owner) {
          return {
            'X-Mock-Auth': JSON.stringify(parsed),
          };
        }
      } catch {
        // Invalid JSON, ignore
      }
    }
  }

  return {};
}
