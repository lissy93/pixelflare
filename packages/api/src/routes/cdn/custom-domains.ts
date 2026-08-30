/**
 * CDN Custom Domain Handler
 * Handles requests from custom domains and routes them to appropriate image serving
 */

import { images } from '@database';
import { eq } from 'drizzle-orm';
import {
  VARIANT_PRESETS,
  DEFAULT_VARIANT,
  type VariantPreset,
  type UrlSafeImageFormat,
  parseCustomTransformParams,
  type CustomTransformParams,
} from '@pixflare/config';
import { extractRequestedFormat } from '@pixflare/shared';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { rewriteProfileHtml } from '@/lib/html-rewriter-handlers';
import type { WaitUntilContext } from './helpers';

/**
 * Extract default hostnames from environment
 * Used to determine if a request is from our domain, localohst or user's custom domain
 */
export function getDefaultHosts(env: Env): string[] {
  const hosts = [env.CDN_PUBLIC_HOST, env.API_HOST.replace('/api', ''), env.APP_HOST].filter(
    (h) => h && !h.includes('/')
  );
  const localHosts = ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'];

  return [...hosts, ...localHosts];
}

/**
 * Validate variant and return error response if invalid
 */
function validateVariant(variant: string, json: (data: unknown, status: number) => Response) {
  if (!VARIANT_PRESETS.includes(variant as VariantPreset)) {
    return json(
      {
        code: 'INVALID_VARIANT',
        message: 'Invalid variant specified',
        details: { allowed_variants: VARIANT_PRESETS },
      },
      400
    );
  }
  return null;
}

/**
 * Validate that FRONTEND_HOST is safe to fetch from (prevent SSRF)
 */
function validateFrontendHost(frontendHost: string): void {
  if (!frontendHost) {
    throw new Error('FRONTEND_HOST not configured');
  }

  // Prevent SSRF by ensuring FRONTEND_HOST doesn't point to internal/private IPs
  // Allow only valid hostnames (no IPs, no localhost, no internal domains)
  const hostname = frontendHost
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0];

  // Block localhost and private IP patterns
  const dangerousPatterns = [
    /^localhost$/i,
    /^127\./,
    /^10\./,
    /^172\.(1[6-9]|2\d|3[01])\./,
    /^192\.168\./,
    /^169\.254\./,
    /^\[?::1\]?$/,
    /^\[?fe80:/i,
    /^\[?fc00:/i,
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(hostname)) {
      throw new Error('FRONTEND_HOST points to internal/private address');
    }
  }
}

interface CustomDomainContext {
  req: { header: (name: string) => string | undefined; url: string; raw: { cf?: unknown } };
  env: Env;
  json: (data: unknown, status: number) => Response;
  executionCtx: WaitUntilContext;
  set: (key: string, value: unknown) => void;
}

/**
 * Helper to check if request has custom transform parameters
 * Returns custom params if present, null otherwise
 */
function getCustomTransformParams(c: CustomDomainContext): CustomTransformParams | null {
  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  return parseCustomTransformParams(searchParamsObj);
}

export async function handleCustomDomainRequest(
  c: CustomDomainContext,
  hostname: string,
  pathname: string,
  serveImage: (
    c: CustomDomainContext,
    owner: string,
    album: string,
    filename: string,
    variant: VariantPreset,
    requestedFormatFromUrl?: UrlSafeImageFormat | null
  ) => Promise<Response>,
  serveImageWithCustomTransform: (
    c: CustomDomainContext,
    owner: string,
    album: string,
    filename: string,
    customParams: CustomTransformParams,
    requestedFormatFromUrl?: UrlSafeImageFormat | null
  ) => Promise<Response>
): Promise<Response | null> {
  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    return null;
  }

  const { resolveCustomDomain, parseCustomDomainPath } =
    await import('@/lib/custom-domain-handler');
  const customDomainResult = await resolveCustomDomain(
    hostname,
    c.env.KV_CACHE,
    getDb(c.env.DB),
    getDefaultHosts(c.env)
  );

  if (!customDomainResult.isCustomDomain) {
    return null;
  }

  if (!customDomainResult.isActive || !customDomainResult.owner) {
    return c.json(
      {
        code: 'CUSTOM_DOMAIN_NOT_ACTIVE',
        message: 'Custom domain is not verified or active. Please verify your domain in settings.',
      },
      503
    );
  }

  const customPath = parseCustomDomainPath(pathname, customDomainResult.owner);

  if (customPath.type === 'profile-path') {
    const profileVisibilityStmt = c.env.DB.prepare(
      'SELECT profile_visibility FROM users WHERE owner = ?'
    );
    const profileData = await profileVisibilityStmt.bind(customDomainResult.owner).first<{
      profile_visibility: 'public' | 'private' | null;
    }>();

    if (profileData?.profile_visibility === 'public') {
      // Mark this request as a proxied profile page (skip CSP in security middleware)
      c.set('skipCDNSecurityHeaders', true);

      // Validate FRONTEND_HOST to prevent SSRF attacks
      validateFrontendHost(c.env.FRONTEND_HOST);

      const profileUrl = `https://${c.env.FRONTEND_HOST}${customPath.profilePath}`;
      try {
        const profileResponse = await fetch(profileUrl, { signal: AbortSignal.timeout(10000) });

        const contentType = profileResponse.headers.get('content-type') || '';
        if (!profileResponse.ok && !contentType.includes('text/html')) {
          return c.json({ code: 'NOT_FOUND', message: 'Profile page not found' }, 404);
        }

        // Use HTMLRewriter for safe HTML transformation instead of regex
        const mainDomain = c.env.CDN_PUBLIC_HOST.startsWith('http')
          ? c.env.CDN_PUBLIC_HOST.replace(/^https?:\/\//, '')
          : c.env.CDN_PUBLIC_HOST;

        const rewrittenResponse = rewriteProfileHtml(
          profileResponse,
          customDomainResult.owner,
          mainDomain
        );

        // Update headers for transformed response
        const headers = new Headers(rewrittenResponse.headers);
        headers.set('Content-Type', 'text/html; charset=utf-8');
        headers.set('Cache-Control', 'public, max-age=300');

        return new Response(rewrittenResponse.body, {
          status: 200,
          headers,
        });
      } catch {
        return c.json({ code: 'SERVICE_UNAVAILABLE', message: 'Failed to load profile page' }, 503);
      }
    }

    const baseHost = c.env.CDN_PUBLIC_HOST.startsWith('http')
      ? c.env.CDN_PUBLIC_HOST
      : `https://${c.env.CDN_PUBLIC_HOST}`;
    return Response.redirect(baseHost, 302);
  }

  if (customPath.type === 'invalid') {
    // Try proxying as static asset from FRONTEND_HOST (/_app/*, /manifest.json, etc.)
    // Validate FRONTEND_HOST to prevent SSRF attacks
    validateFrontendHost(c.env.FRONTEND_HOST);

    const assetUrl = `https://${c.env.FRONTEND_HOST}${pathname}`;
    try {
      const assetResponse = await fetch(assetUrl, { signal: AbortSignal.timeout(10000) });

      if (assetResponse.ok) {
        const headers = new Headers(assetResponse.headers);
        // Override cache headers for static assets
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        // Preserve security headers
        const securityHeaders = [
          'content-security-policy',
          'x-content-type-options',
          'x-frame-options',
          'strict-transport-security',
        ];
        securityHeaders.forEach((header) => {
          const value = assetResponse.headers.get(header);
          if (value) headers.set(header, value);
        });

        return new Response(assetResponse.body, {
          status: assetResponse.status,
          headers,
        });
      }
    } catch {
      // Fetch failed or timed out
    }

    return c.json(
      {
        code: 'INVALID_PATH',
        message: 'Invalid path for custom domain. Use /:id or /:album/:filename',
      },
      404
    );
  }

  if (customPath.type === 'profile') {
    const profileVisibilityStmt = c.env.DB.prepare(
      'SELECT profile_visibility FROM users WHERE owner = ?'
    );
    const profileData = await profileVisibilityStmt.bind(customDomainResult.owner).first<{
      profile_visibility: 'public' | 'private' | null;
    }>();

    if (profileData?.profile_visibility === 'public') {
      // Mark this request as a proxied profile page (skip CSP in security middleware)
      c.set('skipCDNSecurityHeaders', true);

      // Validate FRONTEND_HOST to prevent SSRF attacks
      validateFrontendHost(c.env.FRONTEND_HOST);

      const profileUrl = `https://${c.env.FRONTEND_HOST}/u/${customDomainResult.owner}`;
      try {
        const profileResponse = await fetch(profileUrl, { signal: AbortSignal.timeout(10000) });

        if (!profileResponse.ok) {
          return c.json({ code: 'NOT_FOUND', message: 'Profile not found' }, 404);
        }

        // Use HTMLRewriter for safe HTML transformation instead of regex
        const mainDomain = c.env.CDN_PUBLIC_HOST.startsWith('http')
          ? c.env.CDN_PUBLIC_HOST.replace(/^https?:\/\//, '')
          : c.env.CDN_PUBLIC_HOST;

        const rewrittenResponse = rewriteProfileHtml(
          profileResponse,
          customDomainResult.owner,
          mainDomain
        );

        // Update headers for transformed response
        const headers = new Headers(rewrittenResponse.headers);
        headers.set('Content-Type', 'text/html; charset=utf-8');
        headers.set('Cache-Control', 'public, max-age=300');

        return new Response(rewrittenResponse.body, {
          status: 200,
          headers,
        });
      } catch {
        return c.json({ code: 'SERVICE_UNAVAILABLE', message: 'Failed to load profile' }, 503);
      }
    }

    const baseHost = c.env.CDN_PUBLIC_HOST.startsWith('http')
      ? c.env.CDN_PUBLIC_HOST
      : `https://${c.env.CDN_PUBLIC_HOST}`;
    return Response.redirect(baseHost, 302);
  }

  if (customPath.type === 'id' && customPath.imageId) {
    // Extract requested format from image ID (e.g., "abc123.webp")
    const { baseFilename: cleanId, requestedFormat } = extractRequestedFormat(customPath.imageId);

    const db = getDb(c.env.DB);
    const result = await db.select().from(images).where(eq(images.id, cleanId)).limit(1);

    if (result.length === 0 || result[0].owner !== customDomainResult.owner) {
      // If we thought this was an ID but it doesn't exist, it might actually be an album/filename pair
      // This handles cases where album names happen to be 6 alphanumeric characters (e.g., "images")
      if (customPath.variant) {
        // Retry as album/filename: first part is album, "variant" is actually the filename
        const { requestedFormat: filenameFormat } = extractRequestedFormat(customPath.variant);
        return await serveImage(
          c,
          customDomainResult.owner,
          cleanId, // What we thought was an ID is actually the album
          customPath.variant, // What we thought was a variant is actually the filename
          DEFAULT_VARIANT,
          filenameFormat
        );
      }

      return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
    }

    if (result[0].deleted_at) {
      return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
    }

    const requestedVariant = (customPath.variant || DEFAULT_VARIANT) as VariantPreset;
    const variantError = validateVariant(requestedVariant, c.json);
    if (variantError) return variantError;

    const image = result[0];

    // Check for custom transform parameters
    const customParams = getCustomTransformParams(c);
    if (customParams) {
      return await serveImageWithCustomTransform(
        c,
        image.owner,
        image.album_slug,
        image.filename,
        customParams,
        requestedFormat
      );
    }

    return await serveImage(
      c,
      image.owner,
      image.album_slug,
      image.filename,
      requestedVariant,
      requestedFormat
    );
  }

  if (customPath.type === 'album' && customPath.album && customPath.filename) {
    // Extract requested format from filename
    const { requestedFormat } = extractRequestedFormat(customPath.filename);

    const requestedVariant = (customPath.variant || DEFAULT_VARIANT) as VariantPreset;
    const variantError = validateVariant(requestedVariant, c.json);
    if (variantError) return variantError;

    // Check for custom transform parameters
    const customParams = getCustomTransformParams(c);
    if (customParams) {
      return await serveImageWithCustomTransform(
        c,
        customDomainResult.owner,
        customPath.album,
        customPath.filename,
        customParams,
        requestedFormat
      );
    }

    return await serveImage(
      c,
      customDomainResult.owner,
      customPath.album,
      customPath.filename,
      requestedVariant,
      requestedFormat
    );
  }

  return null;
}
