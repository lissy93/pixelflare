/**
 * CORS Middleware
 * Reusable CORS configuration for different route types
 */

import type { MiddlewareHandler } from 'hono';
import { cors } from 'hono/cors';
import { CORS_API_METHODS, CORS_ALLOWED_HEADERS, CORS_MAX_AGE } from '@pixflare/config';
import { isOriginAllowedByPatterns } from '@/lib/origin-utils';

/**
 * CORS middleware for public API routes
 * Allows requests from:
 * - App domain (APP_HOST)
 * - Root domain (DOMAIN)
 * - Cloudflare Pages domains (.pages.dev) for SSR
 *
 * During SSR on Cloudflare Pages, requests originate from *.pages.dev even though
 * users access the site via the custom domain. We need to allow Pages origins
 * for public endpoints to enable SSR, but only for GET requests without credentials.
 */
export const corsPublicAPI: MiddlewareHandler = cors({
  origin: (origin, c) => {
    const appHost = c.env.APP_HOST;
    const domain = c.env.DOMAIN || appHost;
    const allowedPatterns = [appHost, domain, '.pages.dev'];

    return isOriginAllowedByPatterns(origin, allowedPatterns) ? origin : null;
  },
  credentials: false,
  allowMethods: ['GET', 'OPTIONS'],
  allowHeaders: ['Content-Type'],
  maxAge: 86400,
});

/**
 * CORS middleware for authenticated API routes
 * Only allows requests from app domain with credentials
 */
export const corsAuthenticatedAPI: MiddlewareHandler = cors({
  origin: (origin, c) => {
    const appHost = c.env.APP_HOST;
    const allowedPatterns = [appHost];

    // Allow localhost in development
    if (origin.startsWith('http://localhost:')) {
      return origin;
    }

    return isOriginAllowedByPatterns(origin, allowedPatterns) ? origin : null;
  },
  credentials: true,
  allowMethods: CORS_API_METHODS.split(', '),
  allowHeaders: CORS_ALLOWED_HEADERS.split(', '),
  maxAge: parseInt(CORS_MAX_AGE),
});

/**
 * CORS middleware for Auth.js routes
 * Allows requests from app domain with credentials
 */
export const corsAuthJS: MiddlewareHandler = cors({
  origin: (origin, c) => {
    const appHost = c.env.APP_HOST;

    if (origin.startsWith('http://localhost:')) {
      return origin;
    }

    return isOriginAllowedByPatterns(origin, [appHost]) ? origin : null;
  },
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
});

/**
 * CORS middleware for auth check endpoint
 * Allows requests from app domain with credentials
 */
export const corsAuthCheck: MiddlewareHandler = cors({
  origin: (origin, c) => {
    const appHost = c.env.APP_HOST;

    if (origin.startsWith('http://localhost:')) {
      return origin;
    }

    return isOriginAllowedByPatterns(origin, [appHost]) ? origin : null;
  },
  credentials: true,
  allowMethods: ['GET', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
});
