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
  // CORS_API_METHODS,
  // CORS_ALLOWED_HEADERS,
  // CORS_MAX_AGE,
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

  // Add cache control headers for CDN responses
  if (c.res.status === 200) {
    c.res.headers.set('Cache-Control', CACHE_CONTROL_IMMUTABLE);
  } else if (c.res.status === 404) {
    c.res.headers.set('Cache-Control', CACHE_CONTROL_NOT_FOUND);
  }
}

// /**
//  * Add CORS headers with security in mind
//  * Only allows specific origins, not wildcard
//  */
// export function secureCORS(allowedOrigin: string) {
//   return async (c: Context, next: Next) => {
//     const origin = c.req.header('Origin');

//     // Only set CORS headers if origin matches allowed pattern
//     if (origin && origin.includes(allowedOrigin)) {
//       c.res.headers.set('Access-Control-Allow-Origin', origin);
//       c.res.headers.set('Access-Control-Allow-Credentials', 'true');
//       c.res.headers.set('Access-Control-Allow-Methods', CORS_API_METHODS);
//       c.res.headers.set('Access-Control-Allow-Headers', CORS_ALLOWED_HEADERS);
//       c.res.headers.set('Access-Control-Max-Age', CORS_MAX_AGE);
//     }

//     // Handle preflight requests
//     if (c.req.method === 'OPTIONS') {
//       return new Response('', { status: 204 });
//     }

//     return await next();
//   };
// }
