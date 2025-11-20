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

  // Special CSP for /docs route to allow Scalar API Reference to load
  const path = c.req.path;
  if (path === '/v1/docs') {
    // Permissive CSP for documentation UI (allows Scalar to work with WebAssembly and Google Fonts)
    c.res.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' data: https://cdn.jsdelivr.net https://fonts.gstatic.com; connect-src 'self' https://cdn.jsdelivr.net;"
    );
  } else {
    // Strict CSP for API routes
    c.res.headers.set('Content-Security-Policy', CSP_API);
  }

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
      c.res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      c.res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      c.res.headers.set('Access-Control-Max-Age', '86400'); // 24 hours
    }

    // Handle preflight requests
    if (c.req.method === 'OPTIONS') {
      return new Response('', { status: 204 });
    }

    return await next();
  };
}
