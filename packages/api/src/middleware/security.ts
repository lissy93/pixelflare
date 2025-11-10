/**
 * PixelFlare CDN - Security Headers Middleware
 *
 * Adds security headers to all responses to protect against common web vulnerabilities
 */

import type { Context, Next } from 'hono';
import { SECURITY_HEADERS, CSP_API, CSP_CDN, HSTS_HEADER } from '@pixflare/config';

/**
 * Security headers middleware for API routes
 * Adds comprehensive security headers to protect against XSS, clickjacking, etc.
 */
export async function securityHeadersAPI(c: Context, next: Next) {
  await next();

  // Add standard security headers
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    c.res.headers.set(key, value);
  });

  // Add Content Security Policy for API
  c.res.headers.set('Content-Security-Policy', CSP_API);

  // CRITICAL: Prevent caching of API responses
  // API responses should always be fresh to avoid stale data
  c.res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  c.res.headers.set('Pragma', 'no-cache');
  c.res.headers.set('Expires', '0');

  // Add HSTS (only in production with HTTPS)
  const url = new URL(c.req.url);
  if (url.protocol === 'https:') {
    c.res.headers.set('Strict-Transport-Security', HSTS_HEADER);
  }
}

/**
 * Security headers middleware for CDN routes
 * Less restrictive CSP to allow image embedding
 */
export async function securityHeadersCDN(c: Context, next: Next) {
  await next();

  // Add standard security headers
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    c.res.headers.set(key, value);
  });

  // Add Content Security Policy for CDN (allows image embedding)
  c.res.headers.set('Content-Security-Policy', CSP_CDN);

  // Add HSTS (only in production with HTTPS)
  const url = new URL(c.req.url);
  if (url.protocol === 'https:') {
    c.res.headers.set('Strict-Transport-Security', HSTS_HEADER);
  }

  // Add cache control headers for CDN responses
  if (c.res.status === 200) {
    // Cache successful image responses for 1 year
    c.res.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (c.res.status === 404) {
    // Cache 404s for 5 minutes
    c.res.headers.set('Cache-Control', 'public, max-age=300');
  }
}

/**
 * Add CORS headers with security in mind
 * Only allows specific origins, not wildcard
 */
export function secureCORS(allowedOrigin: string) {
  return async (c: Context, next: Next) => {
    const origin = c.req.header('Origin');

    // Only set CORS headers if origin matches allowed pattern
    if (origin && origin.includes(allowedOrigin)) {
      c.res.headers.set('Access-Control-Allow-Origin', origin);
      c.res.headers.set('Access-Control-Allow-Credentials', 'true');
      c.res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      c.res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      c.res.headers.set('Access-Control-Max-Age', '86400'); // 24 hours
    }

    // Handle preflight requests
    if (c.req.method === 'OPTIONS') {
      return c.text('', 204);
    }

    await next();
  };
}
