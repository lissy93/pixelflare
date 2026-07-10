/**
 * Pixelflare CDN - Security Headers Middleware
 *
 * Adds security headers to all responses to protect against common web vulnerabilities
 */

import type { Context, Next } from 'hono';
import {
  SECURITY_HEADERS_API,
  SECURITY_HEADERS_CDN,
  CSP_API,
  CSP_CDN,
  CSP_API_DOCS,
  CSP_AUTHJS,
  STRICT_TRANSPORT_SECURITY,
  NO_CACHE_HEADERS,
  CACHE_CONTROL_IMMUTABLE,
  CACHE_CONTROL_NOT_FOUND,
} from '@pixflare/config';

/**
 * Security headers middleware for API routes
 * Adds comprehensive security headers to protect against XSS, clickjacking, etc.
 */
export async function securityHeadersAPI(c: Context, next: Next) {
  await next();

  // Add standard security headers for API
  Object.entries(SECURITY_HEADERS_API).forEach(([key, value]) => {
    c.res.headers.set(key, value);
  });

  // Apply appropriate CSP based on route
  const path = c.req.path;
  if (path === '/v1/docs' || path === '/v1/docs/') {
    c.res.headers.set('Content-Security-Policy', CSP_API_DOCS);
  } else if (path.startsWith('/auth/')) {
    c.res.headers.set('Content-Security-Policy', CSP_AUTHJS);
  } else {
    c.res.headers.set('Content-Security-Policy', CSP_API);
  }

  // CRITICAL: Prevent caching of API responses
  Object.entries(NO_CACHE_HEADERS).forEach(([key, value]) => {
    c.res.headers.set(key, value);
  });

  // Add HSTS (only in production with HTTPS)
  const url = new URL(c.req.url);
  if (url.protocol === 'https:') {
    c.res.headers.set('Strict-Transport-Security', STRICT_TRANSPORT_SECURITY);
  }
}

/**
 * Security headers middleware for CDN routes
 * Less restrictive CSP to allow image embedding
 */
export async function securityHeadersCDN(c: Context, next: Next) {
  await next();

  // Skip security headers for proxied profile pages (they need full SvelteKit functionality)
  if (c.get('skipCDNSecurityHeaders')) {
    return;
  }

  // Add standard security headers for CDN (allows embedding)
  Object.entries(SECURITY_HEADERS_CDN).forEach(([key, value]) => {
    c.res.headers.set(key, value);
  });

  // Add Content Security Policy for CDN (allows image embedding)
  c.res.headers.set('Content-Security-Policy', CSP_CDN);

  // Add HSTS (only in production with HTTPS)
  const url = new URL(c.req.url);
  if (url.protocol === 'https:') {
    c.res.headers.set('Strict-Transport-Security', STRICT_TRANSPORT_SECURITY);
  }

  // Default cache headers, but never stomp what the handler set
  // (variant-pending fallbacks and private/encrypted responses manage their own)
  if (!c.res.headers.has('Cache-Control')) {
    if (c.res.status === 200) {
      c.res.headers.set('Cache-Control', CACHE_CONTROL_IMMUTABLE);
    } else if (c.res.status === 404) {
      c.res.headers.set('Cache-Control', CACHE_CONTROL_NOT_FOUND);
    }
  }
}
