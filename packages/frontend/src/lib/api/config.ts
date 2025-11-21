/**
 * API Configuration
 * Shared for all client requests/operations
 */

/**
 * Base URL for API requests
 * - Production: '/api' (same-origin via gateway)
 * - Development: 'http://localhost:8787'
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:8787' : '/api');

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
