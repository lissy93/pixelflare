/**
 * API Request Helper
 *
 * Internal helper for making API requests with consistent configuration
 */

import { safeFetch } from '$lib/utils/fetch';
import { API_BASE_URL, DEFAULT_TIMEOUT, getMockAuthHeader } from './config';

/**
 * Extract Access JWT from CF_Authorization cookie (client-side only)
 * The cookie is set by Cloudflare Access for app.pixelflare.cc and needs to be
 * explicitly sent to api.pixelflare.cc since they're different subdomains
 */
function getAccessJwtFromCookie(): string | null {
  if (typeof document === 'undefined') return null;

  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === 'CF_Authorization') {
      return value;
    }
  }
  return null;
}

/**
 * Internal helper for API requests
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit & {
    errorContext?: string;
    timeout?: number;
    fetch?: typeof fetch;
    sessionCookie?: string;
  } = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const {
    errorContext,
    timeout = DEFAULT_TIMEOUT,
    fetch: customFetch,
    sessionCookie,
    ...fetchOptions
  } = options;

  const headers = new Headers(fetchOptions.headers);
  headers.set('Accept', 'application/json');
  if (fetchOptions.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Add mock auth header for local development testing
  const mockAuthHeaders = getMockAuthHeader();
  for (const [key, value] of Object.entries(mockAuthHeaders)) {
    headers.set(key, value);
  }

  // Server-side: Forward Auth.js session cookie for authenticated requests
  if (typeof window === 'undefined' && sessionCookie) {
    // Use correct cookie name based on environment (matches authjs.ts config)
    const isProd = import.meta.env.MODE === 'production';
    const cookieName = isProd ? '__Secure-authjs.session-token' : 'authjs.session-token';
    headers.set('Cookie', `${cookieName}=${sessionCookie}`);
  }

  // Client-side: Extract JWT from cookie and send as Bearer token (Cloudflare Access only)
  // This is necessary because the CF_Authorization cookie is set for app.pixelflare.cc
  // and won't be automatically sent to api.pixelflare.cc (different subdomain)
  const accessJwt = getAccessJwtFromCookie();
  if (accessJwt && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessJwt}`);
  }

  const response = await safeFetch<T>(url, {
    ...fetchOptions,
    headers,
    credentials: 'include',
    timeout,
    errorContext: errorContext || `${fetchOptions.method || 'GET'} ${endpoint}`,
    fetch: customFetch,
  });

  return response.data;
}
