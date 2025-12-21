/**
 * CDN Custom Domain Handler
 * Handles requests from custom domains and routes them to appropriate image serving
 */

import { images } from '@database';
import { eq } from 'drizzle-orm';
import { VARIANT_PRESETS, DEFAULT_VARIANT, type VariantPreset } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';

/**
 * Extract default hostnames from environment
 */
export function getDefaultHosts(env: Env): string[] {
  return [env.CDN_PUBLIC_HOST, env.API_HOST.replace('/api', ''), env.APP_HOST].filter(
    (h) => h && !h.includes('/')
  );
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
 * Escape regex special characters in string
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface CustomDomainContext {
  req: { header: (name: string) => string | undefined; url: string };
  env: Env;
  json: (data: unknown, status: number) => Response;
  executionCtx: ExecutionContext;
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
    variant: VariantPreset
  ) => Promise<Response>
): Promise<Response | null> {
  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    return null;
  }

  const { resolveCustomDomain, parseCustomDomainPath } = await import('@/lib/custom-domain-handler');
  const customDomainResult = await resolveCustomDomain(
    hostname,
    c.env.KV_CACHE,
    c.env.DB,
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
      (c as any).set('skipCDNSecurityHeaders', true);

      const profileUrl = `https://${c.env.FRONTEND_HOST}${customPath.profilePath}`;
      try {
        const profileResponse = await fetch(profileUrl, { signal: AbortSignal.timeout(10000) });

        const contentType = profileResponse.headers.get('content-type') || '';
        if (!profileResponse.ok && !contentType.includes('text/html')) {
          return c.json({ code: 'NOT_FOUND', message: 'Profile page not found' }, 404);
        }

        let html = await profileResponse.text();

        // Rewrite user profile links to work on custom domain (remove /u/username prefix)
        const userPath = escapeRegex(`/u/${customDomainResult.owner}/`);
        const userPathNoSlash = escapeRegex(`/u/${customDomainResult.owner}`);
        html = html.replace(new RegExp(userPath, 'g'), '/');
        html = html.replace(new RegExp(`${userPathNoSlash}(?=["'<\\s])`, 'g'), '/');

        // Rewrite navbar links to point to main domain (docs, app, etc)
        const mainDomain = c.env.CDN_PUBLIC_HOST.startsWith('http')
          ? c.env.CDN_PUBLIC_HOST
          : `https://${c.env.CDN_PUBLIC_HOST}`;
        const navbarPaths = ['/docs', '/app', '/api'];
        navbarPaths.forEach((path) => {
          const pattern = new RegExp(`href="${escapeRegex(path)}([^"]*)"`, 'g');
          html = html.replace(pattern, `href="${mainDomain}${path}$1"`);
        });

        // Inject username into page so frontend knows who to load
        const usernameScript = `<script>window.__CUSTOM_DOMAIN_USERNAME__ = ${JSON.stringify(customDomainResult.owner)};</script>`;
        html = html.replace('</head>', `${usernameScript}</head>`);

        // Preserve headers from FRONTEND_HOST response
        const headers = new Headers(profileResponse.headers);
        headers.set('Content-Type', 'text/html; charset=utf-8');
        headers.set('Cache-Control', 'public, max-age=300');

        return new Response(html, {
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
      (c as any).set('skipCDNSecurityHeaders', true);

      const profileUrl = `https://${c.env.FRONTEND_HOST}/u/${customDomainResult.owner}`;
      try {
        const profileResponse = await fetch(profileUrl, { signal: AbortSignal.timeout(10000) });

        if (!profileResponse.ok) {
          return c.json({ code: 'NOT_FOUND', message: 'Profile not found' }, 404);
        }

        let html = await profileResponse.text();

        // Rewrite user profile links to work on custom domain (remove /u/username prefix)
        const userPath = escapeRegex(`/u/${customDomainResult.owner}/`);
        const userPathNoSlash = escapeRegex(`/u/${customDomainResult.owner}`);
        html = html.replace(new RegExp(userPath, 'g'), '/');
        html = html.replace(new RegExp(`${userPathNoSlash}(?=["'<\\s])`, 'g'), '/');

        // Rewrite navbar links to point to main domain (docs, app, etc)
        const mainDomain = c.env.CDN_PUBLIC_HOST.startsWith('http')
          ? c.env.CDN_PUBLIC_HOST
          : `https://${c.env.CDN_PUBLIC_HOST}`;
        const navbarPaths = ['/docs', '/app', '/api'];
        navbarPaths.forEach((path) => {
          const pattern = new RegExp(`href="${escapeRegex(path)}([^"]*)"`, 'g');
          html = html.replace(pattern, `href="${mainDomain}${path}$1"`);
        });

        // Inject username into page so frontend knows who to load
        const usernameScript = `<script>window.__CUSTOM_DOMAIN_USERNAME__ = ${JSON.stringify(customDomainResult.owner)};</script>`;
        html = html.replace('</head>', `${usernameScript}</head>`);

        // Preserve headers from FRONTEND_HOST response
        const headers = new Headers(profileResponse.headers);
        headers.set('Content-Type', 'text/html; charset=utf-8');
        headers.set('Cache-Control', 'public, max-age=300');

        return new Response(html, {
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
    const db = getDb(c.env.DB);
    const result = await db.select().from(images).where(eq(images.id, customPath.imageId)).limit(1);

    if (result.length === 0 || result[0].owner !== customDomainResult.owner) {
      return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
    }

    if (result[0].deleted_at) {
      return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
    }

    const requestedVariant = (customPath.variant || DEFAULT_VARIANT) as VariantPreset;
    const variantError = validateVariant(requestedVariant, c.json);
    if (variantError) return variantError;

    const image = result[0];
    return await serveImage(c, image.owner, image.album_slug, image.filename, requestedVariant);
  }

  if (customPath.type === 'album' && customPath.album && customPath.filename) {
    const requestedVariant = (customPath.variant || DEFAULT_VARIANT) as VariantPreset;
    const variantError = validateVariant(requestedVariant, c.json);
    if (variantError) return variantError;

    return await serveImage(c, customDomainResult.owner, customPath.album, customPath.filename, requestedVariant);
  }

  return null;
}
