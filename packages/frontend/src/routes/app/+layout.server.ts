/**
 * App Layout Server Load
 *
 * Server-side authentication guard for all /app routes.
 * Ensures users are authenticated before accessing protected content.
 *
 * Auth mode handling:
 * - authjs: Validates Auth.js session cookie, redirects to /auth/signin if invalid
 * - cloudflare: SSR disabled, this code doesn't run (client-side only)
 * - none: No authentication required, allows all requests
 */

import { redirect } from '@sveltejs/kit';
import type { ServerLoad } from '@sveltejs/kit';
import { checkAuthWithCookie } from '$lib/api/operations/auth-server';
import { logger } from '$lib/utils/logger';

const AUTH_MODE = import.meta.env.VITE_AUTH_MODE || 'cloudflare';

export const load: ServerLoad = async ({ cookies, url, fetch }) => {
  // No-auth mode: Skip all authentication checks
  if (AUTH_MODE === 'none') {
    logger.debug('Auth mode is "none", skipping authentication', { path: url.pathname });
    return { sessionToken: undefined };
  }

  // Cloudflare Access mode: SSR should be disabled, but handle gracefully
  if (AUTH_MODE === 'cloudflare') {
    logger.warn('SSR enabled with Cloudflare Access mode - this should not happen', {
      path: url.pathname,
    });
    return { sessionToken: undefined };
  }

  // Auth.js mode: Validate session cookie
  try {
    // Extract Auth.js session token from cookies
    // Try production cookie name first, fallback to development
    const sessionToken =
      cookies.get('__Secure-authjs.session-token') || cookies.get('authjs.session-token');

    if (!sessionToken) {
      logger.debug('No session token found in cookies', { path: url.pathname });
      throw redirect(
        302,
        `/auth/signin?callbackUrl=${encodeURIComponent(url.pathname + url.search)}`
      );
    }

    // Validate authentication server-side
    const isAuthenticated = await checkAuthWithCookie(sessionToken, fetch);

    if (!isAuthenticated) {
      logger.warn('Session token validation failed', { path: url.pathname });
      throw redirect(
        302,
        `/auth/signin?callbackUrl=${encodeURIComponent(url.pathname + url.search)}`
      );
    }

    // Pass session token to child pages for API requests
    return { sessionToken };
  } catch (error) {
    // If it's already a redirect, re-throw it
    if (error instanceof Response && error.status >= 300 && error.status < 400) {
      throw error;
    }

    // For other errors (API down, network failure), log and redirect
    logger.error('Auth guard error', { error, path: url.pathname });
    throw redirect(
      302,
      `/auth/signin?callbackUrl=${encodeURIComponent(url.pathname + url.search)}`
    );
  }
};
