/**
 * Custom Domain Middleware
 *
 * Handles requests from custom domains, routing them to appropriate
 * handlers (profile pages or image serving) and blocking API routes.
 */

import type { Context, Next } from 'hono';
import type { Env } from '@pixflare/shared/types';

/**
 * Custom domain middleware
 *
 * This middleware should be registered early in the app lifecycle (before routers).
 * It intercepts requests to custom domains and handles them appropriately.
 *
 * Flow:
 * 1. Skip if custom domains feature is disabled
 * 2. Skip if request is to a default host (API_HOST, CDN_PUBLIC_HOST, APP_HOST)
 * 3. Block API/auth routes on custom domains (403)
 * 4. Handle custom domain requests (profile pages, images)
 * 5. Pass through if not handled
 */
export async function customDomainMiddleware(c: Context<{ Bindings: Env }>, next: Next) {
  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    return next();
  }

  const url = new URL(c.req.url);
  const { getDefaultHosts } = await import('@/routes/cdn/custom-domains');
  const defaultHosts = getDefaultHosts(c.env);

  // Skip custom domain logic for default hosts
  if (defaultHosts.includes(url.hostname)) {
    return next();
  }

  // On custom domains, block API, auth, and health routes
  const path = c.req.path;
  if (
    path.startsWith('/v1') ||
    path.startsWith('/auth') ||
    path === '/_auth-check' ||
    path === '/health'
  ) {
    return c.json(
      {
        code: 'FORBIDDEN',
        message: 'API routes are not available on custom domains',
      },
      403
    );
  }

  // Handle custom domain requests (profile pages and CDN routes)
  const { handleCustomDomainRequest } = await import('@/routes/cdn/custom-domains');
  const { serveImage } = await import('@/routes/cdn/core-serving');
  const { serveImageWithCustomTransform } = await import('@/routes/cdn/custom-transforms');
  const customDomainResponse = await handleCustomDomainRequest(
    c,
    url.hostname,
    url.pathname,
    serveImage,
    serveImageWithCustomTransform
  );
  if (customDomainResponse) {
    return customDomainResponse;
  }

  return next();
}
