/**
 * Pixelflare CDN - CDN Router
 *
 * Public CDN routes for serving images and variants.
 * Routes:
 * - /{owner}/{album}/{filename} → default variant
 * - /{owner}/{album}/{filename}/{variant} → specific variant
 * - /{shortId} → 301 redirect to canonical URL
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { CORS_HEADERS_CDN } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { serveImage } from './cdn/core-serving';
import { handleCustomDomainRequest } from './cdn/custom-domains';
import {
  handleServeImageOriginal,
  handleServeImageVariant,
  handleServeImageById,
  handleServeImageVariantById,
} from './cdn/handlers';
import {
  serveImageOriginalRoute,
  serveImageVariantRoute,
  serveImageByIdRoute,
  serveImageVariantByIdRoute,
} from '@/schemas/cdn';

export const cdnRouter = new OpenAPIHono<{ Bindings: Env }>();

/**
 * Auth check endpoint (for homepage to detect logged-in users)
 */
cdnRouter.get('/app/_auth-check', (c) => {
  // This will be protected by Cloudflare Access at the edge
  // If the request reaches here, user is authenticated
  return c.body(null, 204);
});

/**
 * Handle OPTIONS requests for CDN (CORS preflight)
 */
cdnRouter.options('/*', () => {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS_CDN,
  });
});

/**
 * Middleware: Handle custom domain requests
 */
cdnRouter.use('/*', async (c, next) => {
  const url = new URL(c.req.url);
  const hostname = url.hostname;
  const pathname = url.pathname;

  const customDomainResponse = await handleCustomDomainRequest(c, hostname, pathname, serveImage);
  if (customDomainResponse) {
    return customDomainResponse;
  }

  return next();
});

/**
 * GET /{owner}/{album}/{filename}
 * Serve image (original size or custom transform via query params)
 */
cdnRouter.openapi(serveImageOriginalRoute, handleServeImageOriginal);

/**
 * GET /{owner}/{album}/{filename}/{variant}
 * Serve image variant (with optional custom transform params)
 */
cdnRouter.openapi(serveImageVariantRoute, handleServeImageVariant);

/**
 * GET /i/{id}
 * Serve image by short ID (original or custom transform via query params)
 */
cdnRouter.openapi(serveImageByIdRoute, handleServeImageById);

/**
 * GET /i/{id}/{variant}
 * Serve image variant by short ID (with optional custom transform params)
 */
cdnRouter.openapi(serveImageVariantByIdRoute, handleServeImageVariantById);

