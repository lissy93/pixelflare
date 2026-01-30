/**
 * Server-Side Auth Operations
 *
 * Auth functions that run only during SSR to check authentication
 * using forwarded cookies. These should never run in the browser.
 */

import { API_BASE_URL } from '../config';
import { logger } from '$lib/utils/logger';

/**
 * Check authentication status using session cookie (server-side only)
 * @param sessionToken - The Auth.js session token from cookies
 * @param fetch - SvelteKit's server fetch function
 * @returns true if authenticated, false otherwise
 */
export async function checkAuthWithCookie(
  sessionToken: string,
  fetch: typeof globalThis.fetch
): Promise<boolean> {
  try {
    // Determine cookie name based on environment
    // Production: __Secure-authjs.session-token, Development: authjs.session-token
    const isProd = import.meta.env.MODE === 'production';
    const cookieName = isProd ? '__Secure-authjs.session-token' : 'authjs.session-token';

    const response = await fetch(`${API_BASE_URL}/_auth-check`, {
      headers: {
        Cookie: `${cookieName}=${sessionToken}`,
      },
    });

    const isAuthenticated = response.status === 204;

    if (!isAuthenticated) {
      logger.debug('Auth check failed', { status: response.status });
    }

    return isAuthenticated;
  } catch (error) {
    logger.error('Auth check error', { error });
    return false;
  }
}
