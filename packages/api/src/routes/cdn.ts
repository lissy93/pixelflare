/**
 * PixelFlare CDN - CDN Router
 *
 * Public CDN routes for serving images and variants.
 * Routes:
 * - /{owner}/{album}/{filename} → default variant
 * - /{owner}/{album}/{filename}/{variant} → specific variant
 * - /{shortId} → 301 redirect to canonical URL
 */

import { eq, and, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import {
  VARIANT_PRESETS,
  CACHE_CONTROL_IMMUTABLE,
  CACHE_CONTROL_VARIANT_PENDING,
  DEFAULT_VARIANT,
  type VariantPreset,
  RATE_LIMIT_CDN_MAX,
  RATE_LIMIT_WINDOW_MS,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { parseCdnPath, buildCdnUrl } from '@pixflare/shared/urls';
import { now } from '@pixflare/shared/utils';
import { images } from '../../../database/schema';
import { getDb } from '@/lib/db';
import { enqueueVariantGeneration } from '@/lib/queue';
import { checkCdnRateLimit } from '@/lib/rate-limit';
import { getObject, getVariantKey, getOriginalKey } from '@/lib/storage';
import { shouldGenerateVariant } from '@/lib/variants';
import { getLogger } from '@/middleware/logging';

export const cdnRouter = new Hono<{ Bindings: Env }>();

/**
 * Verify access to private images
 * Returns the authenticated owner, or null if not authenticated
 * SECURITY: This function does NOT take imageOwner as input to prevent TOCTOU race conditions
 */
async function getAuthenticatedOwner(
  c: {
    req: { header: (name: string) => string | undefined };
    env: Env;
  }
): Promise<string | null> {
  // Import auth utilities
  const { verifyAccessJwt, verifyApiKey } = await import('@/middleware/auth');

  // Check for API key in Authorization header
  const authHeader = c.req.header('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);

    // Try API key verification first
    const apiKeyResult = await verifyApiKey(token, c.env);
    if (apiKeyResult) {
      // SECURITY: Verify API key has images:read scope for private image access
      if (!apiKeyResult.scopes.includes('images:read')) {
        return null;
      }
      return apiKeyResult.owner;
    }

    // Try Access JWT verification (only if configured)
    if (c.env.CF_ACCESS_CERTS_URL && c.env.CF_ACCESS_AUD) {
      const claims = await verifyAccessJwt(token, c.env.CF_ACCESS_CERTS_URL, c.env.CF_ACCESS_AUD);
      if (claims) {
        const { extractOwnerFromClaims } = await import('@/middleware/auth');
        const db = getDb(c.env.DB);
        return await extractOwnerFromClaims(claims, db);
      }
    }
  }

  // Check for Access JWT in header or cookie
  let accessJwt = c.req.header('Cf-Access-Jwt-Assertion');
  if (!accessJwt) {
    const cookieHeader = c.req.header('Cookie');
    if (cookieHeader) {
      const match = cookieHeader.match(/CF_Authorization=([^;]+)/);
      if (match) {
        accessJwt = match[1];
      }
    }
  }

  if (accessJwt && c.env.CF_ACCESS_CERTS_URL && c.env.CF_ACCESS_AUD) {
    const claims = await verifyAccessJwt(accessJwt, c.env.CF_ACCESS_CERTS_URL, c.env.CF_ACCESS_AUD);
    if (claims) {
      const { extractOwnerFromClaims } = await import('@/middleware/auth');
      const db = getDb(c.env.DB);
      return await extractOwnerFromClaims(claims, db);
    }
  }

  return null;
}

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
cdnRouter.options('/*', (c) => {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
});

/**
 * Handle CDN requests
 */
cdnRouter.get('/*', async (c) => {
  const pathname = new URL(c.req.url).pathname;
  const parsed = parseCdnPath(pathname);

  // Short ID redirect
  if (parsed.isShortId) {
    const db = getDb(c.env.DB);
    const imageId = pathname.substring(1); // Remove leading slash

    const result = await db.select().from(images).where(eq(images.id, imageId)).limit(1);

    if (result.length === 0) {
      return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
    }

    const image = result[0];
    const canonicalUrl = buildCdnUrl(
      c.env.CDN_PUBLIC_HOST,
      image.owner,
      image.album_slug,
      image.filename
    );

    return c.redirect(canonicalUrl, 301);
  }

  // Full path: /{owner}/{album}/{filename}/{variant?}
  if (parsed.owner && parsed.album && parsed.filename) {
    const requestedVariant = (parsed.variant || DEFAULT_VARIANT) as VariantPreset;

    // Validate variant
    if (!VARIANT_PRESETS.includes(requestedVariant)) {
      return c.json(
        {
          code: 'INVALID_VARIANT',
          message: 'Invalid variant specified',
          details: { allowed_variants: VARIANT_PRESETS },
        },
        400
      );
    }

    try {
      return await serveImage(c, parsed.owner, parsed.album, parsed.filename, requestedVariant);
    } catch (error) {
      const logger = getLogger(c);
      logger.error('Failed to serve image', error, {
        owner: parsed.owner,
        album: parsed.album,
        filename: parsed.filename,
        variant: requestedVariant,
      });
      return c.json({ code: 'INTERNAL_ERROR', message: 'Failed to serve image' }, 500);
    }
  }

  // Not a valid CDN path
  return c.json({ code: 'NOT_FOUND', message: 'Resource not found' }, 404);
});

/**
 * Serve an image (original or variant)
 */
async function serveImage(
  c: {
    req: { header: (name: string) => string | undefined; url: string };
    env: Env;
    json: (data: unknown, status: number) => Response;
  },
  owner: string,
  album: string,
  filename: string,
  variant: VariantPreset
): Promise<Response> {
  const db = getDb(c.env.DB);
  const bucket = c.env.R2_BUCKET;

  // SECURITY: Get authenticated owner BEFORE fetching image to prevent TOCTOU
  const authenticatedOwner = await getAuthenticatedOwner(c);

  // Look up image in database
  const result = await db
    .select()
    .from(images)
    .where(
      and(
        eq(images.owner, owner),
        eq(images.album_slug, album),
        eq(images.filename, filename),
        isNull(images.deleted_at)
      )
    )
    .limit(1);

  if (result.length === 0) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
  }

  const image = result[0];

  // SECURITY: Check privacy ATOMICALLY with owner check to prevent race conditions
  // The image owner cannot change between this check and serving the file
  if (image.is_private) {
    if (!authenticatedOwner || authenticatedOwner !== image.owner) {
      return c.json({ code: 'FORBIDDEN', message: 'Image is private' }, 403);
    }
  }

  // Check if uploaded
  if (!image.uploaded) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not yet uploaded' }, 404);
  }

  // Try to serve variant first
  const variantKey = getVariantKey(owner, album, filename, variant);
  const variantObject = await getObject(bucket, variantKey);

  // If variant doesn't exist, generate it
  if (!variantObject) {
    // Check rate limit for variant generation (prevent abuse)
    const clientIp = c.req.header('CF-Connecting-IP') || '0.0.0.0';
    const rateLimit = await checkCdnRateLimit(
      c.env.KV_CACHE,
      clientIp,
      RATE_LIMIT_CDN_MAX,
      RATE_LIMIT_WINDOW_MS
    );

    if (!rateLimit.allowed) {
      return c.json(
        {
          code: 'RATE_LIMITED',
          message: 'Too many variant generation requests',
        },
        429
      );
    }

    // Get original image
    const originalKey = getOriginalKey(owner, album, filename);
    const originalObject = await getObject(bucket, originalKey);

    if (!originalObject) {
      return c.json({ code: 'NOT_FOUND', message: 'Original image not found' }, 404);
    }

    // Check if we should generate this variant for this content type
    const contentType = image.content_type || 'image/jpeg';
    if (!shouldGenerateVariant(contentType, variant)) {
      // For SVG, just serve the original
      return new Response(originalObject.body, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': CACHE_CONTROL_IMMUTABLE,
          ETag: originalObject.etag || '',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    // Enqueue variant generation for future requests (if queues are enabled)
    let variantStatus = 'unavailable';
    if (c.env.VARIANT_QUEUE) {
      await enqueueVariantGeneration(c.env.VARIANT_QUEUE, image.id, owner, album, filename, variant);
      variantStatus = 'generating';
    }

    // For now, serve the original (variant will be available on next request if queues enabled)
    // Without queues, variants are not generated automatically
    return new Response(originalObject.body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': c.env.VARIANT_QUEUE ? CACHE_CONTROL_VARIANT_PENDING : CACHE_CONTROL_IMMUTABLE,
        ETag: originalObject.etag || '',
        'X-Variant-Status': variantStatus,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  // Serve the variant
  const contentType = image.content_type || 'image/jpeg';

  // Update last_accessed_at (fire and forget - non-critical, log errors but don't fail request)
  const logger = getLogger(c);
  db.update(images)
    .set({ last_accessed_at: now() })
    .where(eq(images.id, image.id))
    .run()
    .catch((error) => {
      logger.warn('Failed to update last_accessed_at', { imageId: image.id, error });
    });

  return new Response(variantObject.body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': CACHE_CONTROL_IMMUTABLE,
      ETag: variantObject.etag || '',
      'Content-Disposition': 'inline',
      'X-Image-ID': image.id,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
