/**
 * Pixelflare CDN - CDN Router
 *
 * Public CDN routes for serving images and variants.
 * Routes:
 * - /{owner}/{album}/{filename} → default variant
 * - /{owner}/{album}/{filename}/{variant} → specific variant
 * - /{shortId} → 301 redirect to canonical URL
 */

import type { RequestInitCfProperties, R2Bucket } from '@cloudflare/workers-types';
import { images } from '@database';
import { OpenAPIHono } from '@hono/zod-openapi';
import { eq, and } from 'drizzle-orm';
import {
  VARIANT_PRESETS,
  CACHE_CONTROL_IMMUTABLE,
  CORS_HEADERS_CDN,
  DEFAULT_VARIANT,
  type VariantPreset,
  RATE_LIMIT_CDN_MAX,
  RATE_LIMIT_WINDOW_MS,
  CONTENT_DISPOSITION_INLINE,
  X_VARIANT_STATUS,
  X_IMAGE_ID,
  DEFAULT_IMAGE_MIME_TYPE,
  type CustomTransformParams,
  parseCustomTransformParams,
  buildCustomVariantKey,
  CUSTOM_TRANSFORM_RATE_LIMIT,
  CUSTOM_TRANSFORM_RATE_LIMIT_WINDOW_MS,
  MAX_CUSTOM_VARIANTS_PER_IMAGE,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { now } from '@pixflare/shared/utils';
import { writeDataPoint } from '@/lib/analytics';
import { getDb } from '@/lib/db';
import { enqueueVariantGeneration } from '@/lib/queue';
import { checkCdnRateLimit, checkCustomTransformRateLimit } from '@/lib/rate-limit';
import { getObject, getVariantKey, getOriginalKey } from '@/lib/storage';
import { shouldGenerateVariant, buildCfImageOptions, buildCustomCfImageOptions } from '@/lib/variants';
import { getLogger } from '@/middleware/logging';
import {
  serveImageOriginalRoute,
  serveImageVariantRoute,
  serveImageByIdRoute,
  serveImageVariantByIdRoute,
} from '@/schemas/cdn';

export const cdnRouter = new OpenAPIHono<{ Bindings: Env }>();

function trackImageServe(
  ctx: ExecutionContext,
  env: Env,
  data: {
    owner: string;
    imageId: string;
    variant: string;
    statusCode: number;
    bytesTransferred: number;
    cfIpCountry: string | null;
  }
): void {
  ctx.waitUntil(
    writeDataPoint(env, {
      owner: data.owner,
      imageId: data.imageId,
      variant: data.variant,
      statusCode: data.statusCode,
      country: data.cfIpCountry,
      bytesTransferred: data.bytesTransferred,
      requestId: crypto.randomUUID(),
    })
  );
}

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
    const clientIp = c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for')?.split(',')[0];
    const apiKeyResult = await verifyApiKey(token, c.env, clientIp);
    if (apiKeyResult) {
      // SECURITY: Verify API key has read scope for private image access
      if (!apiKeyResult.scopes.includes('read')) {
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
 * Count existing custom variants for an image
 */
async function countCustomVariants(
  bucket: R2Bucket,
  owner: string,
  album: string,
  filename: string
): Promise<number> {
  const prefix = `${owner}/${album}/${filename}-custom-`;
  const listed = await bucket.list({ prefix });
  return listed.objects.length;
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
cdnRouter.options('/*', () => {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS_CDN,
  });
});

/**
 * Handle custom domain requests
 * Returns Response if this is a custom domain request, null otherwise
 */
async function handleCustomDomainRequest(
  c: {
    req: { header: (name: string) => string | undefined; url: string };
    env: Env;
    json: (data: unknown, status: number) => Response;
    executionCtx: ExecutionContext;
  },
  hostname: string,
  pathname: string
): Promise<Response | null> {
  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    return null;
  }

  const { resolveCustomDomain, parseCustomDomainPath } = await import('@/lib/custom-domain-handler');
  const defaultHosts = [
    c.env.CDN_PUBLIC_HOST,
    c.env.API_HOST.replace('/api', ''),
    c.env.APP_HOST,
  ].filter((h) => h && !h.includes('/'));

  const customDomainResult = await resolveCustomDomain(
    hostname,
    c.env.KV_CACHE,
    c.env.DB,
    defaultHosts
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

  const customPath = parseCustomDomainPath(pathname);

  if (customPath.type === 'invalid') {
    return c.json(
      {
        code: 'INVALID_PATH',
        message: 'Invalid path for custom domain. Use /:id or /:album/:filename',
      },
      404
    );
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

    const image = result[0];
    return await serveImage(c, image.owner, image.album_slug, image.filename, requestedVariant);
  }

  if (customPath.type === 'album' && customPath.album && customPath.filename) {
    const requestedVariant = (customPath.variant || DEFAULT_VARIANT) as VariantPreset;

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

    return await serveImage(c, customDomainResult.owner, customPath.album, customPath.filename, requestedVariant);
  }

  return null;
}

/**
 * Middleware: Handle custom domain requests
 */
cdnRouter.use('/*', async (c, next) => {
  const url = new URL(c.req.url);
  const hostname = url.hostname;
  const pathname = url.pathname;

  const customDomainResponse = await handleCustomDomainRequest(c, hostname, pathname);
  if (customDomainResponse) {
    return customDomainResponse;
  }

  return next();
});

/**
 * GET /{owner}/{album}/{filename}
 * Serve image (original size or custom transform via query params)
 */
cdnRouter.openapi(serveImageOriginalRoute, async (c) => {
  const { owner, album, filename } = c.req.valid('param');

  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  const customParams = parseCustomTransformParams(searchParamsObj);

  if (customParams) {
    return await serveImageWithCustomTransform(c, owner, album, filename, customParams);
  }

  return await serveImage(c, owner, album, filename, DEFAULT_VARIANT);
});

/**
 * GET /{owner}/{album}/{filename}/{variant}
 * Serve image variant (with optional custom transform params)
 */
cdnRouter.openapi(serveImageVariantRoute, async (c) => {
  const { owner, album, filename, variant } = c.req.valid('param');

  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  const customParams = parseCustomTransformParams(searchParamsObj);

  if (customParams) {
    return await serveImageWithCustomTransform(c, owner, album, filename, customParams);
  }

  return await serveImage(c, owner, album, filename, variant as VariantPreset);
});

/**
 * GET /i/{id}
 * Serve image by short ID (original or custom transform via query params)
 */
cdnRouter.openapi(serveImageByIdRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const result = await db.select().from(images).where(eq(images.id, id)).limit(1);

  if (result.length === 0) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
  }

  const image = result[0];

  if (image.deleted_at) {
    return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
  }

  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  const customParams = parseCustomTransformParams(searchParamsObj);

  if (customParams) {
    return await serveImageWithCustomTransform(c, image.owner, image.album_slug, image.filename, customParams);
  }

  return await serveImage(c, image.owner, image.album_slug, image.filename, DEFAULT_VARIANT);
});

/**
 * GET /i/{id}/{variant}
 * Serve image variant by short ID (with optional custom transform params)
 */
cdnRouter.openapi(serveImageVariantByIdRoute, async (c) => {
  const { id, variant } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const result = await db.select().from(images).where(eq(images.id, id)).limit(1);

  if (result.length === 0) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
  }

  const image = result[0];

  if (image.deleted_at) {
    return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
  }

  const url = new URL(c.req.url);
  const searchParamsObj = Object.fromEntries(url.searchParams.entries());
  const customParams = parseCustomTransformParams(searchParamsObj);

  if (customParams) {
    return await serveImageWithCustomTransform(c, image.owner, image.album_slug, image.filename, customParams);
  }

  return await serveImage(c, image.owner, image.album_slug, image.filename, variant as VariantPreset);
});

/**
 * Serve an image (original or variant)
 */
async function serveImage(
  c: {
    req: { header: (name: string) => string | undefined; url: string };
    env: Env;
    json: (data: unknown, status: number) => Response;
    executionCtx: ExecutionContext;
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
  // First check if image exists (including deleted)
  const imageCheck = await db
    .select()
    .from(images)
    .where(and(eq(images.owner, owner), eq(images.album_slug, album), eq(images.filename, filename)))
    .limit(1);

  if (imageCheck.length === 0) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
  }

  // Return 410 Gone if image is deleted
  if (imageCheck[0].deleted_at) {
    return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
  }

  const image = imageCheck[0];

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

  // If requesting original variant, serve it directly
  if (variant === 'original') {
    const originalKey = getOriginalKey(owner, album, filename);
    const originalObject = await getObject(bucket, originalKey);

    if (!originalObject) {
      return c.json({ code: 'NOT_FOUND', message: 'Original image not found' }, 404);
    }

    const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;
    const bytesTransferred = Number(originalObject.size || 0);

    // Track analytics for original image serve
    trackImageServe(c.executionCtx, c.env, {
      owner,
      imageId: image.id,
      variant: 'original',
      statusCode: 200,
      bytesTransferred,
      cfIpCountry: c.req.header('CF-IPCountry') || null,
    });

    return new Response(originalObject.body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': CACHE_CONTROL_IMMUTABLE,
        ETag: originalObject.etag || '',
        'X-Variant-Status': 'original',
        ...CORS_HEADERS_CDN,
      },
    });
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
    const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;
    if (!shouldGenerateVariant(contentType, variant)) {
      // For SVG, just serve the original (vector graphics scale infinitely)
      // Track analytics for SVG serve
      const bytesTransferred = Number(originalObject.size || 0);
      trackImageServe(c.executionCtx, c.env, {
        owner,
        imageId: image.id,
        variant: '',
        statusCode: 200,
        bytesTransferred,
        cfIpCountry: c.req.header('CF-IPCountry') || null,
      });

      return new Response(originalObject.body, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': CACHE_CONTROL_IMMUTABLE,
          ETag: originalObject.etag || '',
          ...CORS_HEADERS_CDN,
        },
      });
    }

    // Cloudflare Image Resizing for R2-served images
    // We need to fetch from the R2 bucket's public custom domain with cf.image options
    // If R2 custom domain is configured, use it; otherwise fall back to serving original
    const r2CustomDomain = c.env.R2_CUSTOM_DOMAIN;

    if (r2CustomDomain) {
      // Fetch from R2 custom domain with image transformation
      const r2ImageUrl = `https://${r2CustomDomain}/${originalKey}`;
      const cfOptions = buildCfImageOptions(variant);

      try {
        const transformedResponse = await fetch(r2ImageUrl, {
          cf: cfOptions as RequestInitCfProperties,
        });

        if (transformedResponse.ok) {
          // Check if image was actually resized by looking at cf-resized header
          const cfResized = transformedResponse.headers.get('cf-resized');
          const wasTransformed = cfResized !== null;

          // Also enqueue for persistent R2 storage (if queues enabled and transformed)
          if (wasTransformed && c.env.VARIANT_QUEUE) {
            enqueueVariantGeneration(
              c.env.VARIANT_QUEUE,
              image.id,
              owner,
              album,
              filename,
              variant
            ).catch(() => {
              /* ignore queue errors */
            });
          }

          // Track analytics for transformed image
          const contentLength = transformedResponse.headers.get('Content-Length');
          const bytesTransferred = contentLength ? parseInt(contentLength, 10) : 0;
          trackImageServe(c.executionCtx, c.env, {
            owner,
            imageId: image.id,
            variant: wasTransformed ? variant : '', // Only track as variant if actually transformed
            statusCode: 200,
            bytesTransferred,
            cfIpCountry: c.req.header('CF-IPCountry') || null,
          });

          return new Response(transformedResponse.body, {
            headers: {
              'Content-Type': transformedResponse.headers.get('Content-Type') || contentType,
              'Cache-Control': CACHE_CONTROL_IMMUTABLE,
              ETag: transformedResponse.headers.get('ETag') || '',
              [X_VARIANT_STATUS]: wasTransformed ? 'transformed' : 'passthrough',
              ...(cfResized ? { 'X-CF-Resized': cfResized } : {}),
              ...CORS_HEADERS_CDN,
            },
          });
        }
      } catch {
        // Fall through to serve original
      }
    }

    // No R2 custom domain or transformation failed - serve original
    // Enqueue for background generation if queues are enabled
    let variantStatus = 'original';
    if (c.env.VARIANT_QUEUE) {
      enqueueVariantGeneration(c.env.VARIANT_QUEUE, image.id, owner, album, filename, variant).catch(
        () => {
          /* ignore queue errors */
        }
      );
      variantStatus = 'generating';
    }

    // Track analytics for original image serve
    const bytesTransferred = Number(originalObject.size || 0);
    trackImageServe(c.executionCtx, c.env, {
      owner,
      imageId: image.id,
      variant: '', // Empty string indicates original image
      statusCode: 200,
      bytesTransferred,
      cfIpCountry: c.req.header('CF-IPCountry') || null,
    });

    return new Response(originalObject.body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': CACHE_CONTROL_IMMUTABLE,
        ETag: originalObject.etag || '',
        [X_VARIANT_STATUS]: variantStatus,
        ...CORS_HEADERS_CDN,
      },
    });
  }

  // Serve the variant
  const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;

  // Update last_accessed_at (fire and forget - non-critical, log errors but don't fail request)
  const logger = getLogger(c);
  db.update(images)
    .set({ last_accessed_at: now() })
    .where(eq(images.id, image.id))
    .run()
    .catch((error) => {
      logger.warn('Failed to update last_accessed_at', { imageId: image.id, error });
    });

  // Track analytics (fire and forget - non-blocking)
  const bytesTransferred = Number(variantObject.size || 0);
  trackImageServe(c.executionCtx, c.env, {
    owner,
    imageId: image.id,
    variant,
    statusCode: 200,
    bytesTransferred,
    cfIpCountry: c.req.header('CF-IPCountry') || null,
  });

  return new Response(variantObject.body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': CACHE_CONTROL_IMMUTABLE,
      ETag: variantObject.etag || '',
      'Content-Disposition': CONTENT_DISPOSITION_INLINE,
      [X_IMAGE_ID]: image.id,
      ...CORS_HEADERS_CDN,
    },
  });
}

/**
 * Serve an image with custom transformation params
 */
async function serveImageWithCustomTransform(
  c: {
    req: { header: (name: string) => string | undefined; url: string };
    env: Env;
    json: (data: unknown, status: number) => Response;
    executionCtx: ExecutionContext;
  },
  owner: string,
  album: string,
  filename: string,
  customParams: CustomTransformParams
): Promise<Response> {
  const db = getDb(c.env.DB);
  const bucket = c.env.R2_BUCKET;

  const authenticatedOwner = await getAuthenticatedOwner(c);

  const imageCheck = await db
    .select()
    .from(images)
    .where(and(eq(images.owner, owner), eq(images.album_slug, album), eq(images.filename, filename)))
    .limit(1);

  if (imageCheck.length === 0) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
  }

  if (imageCheck[0].deleted_at) {
    return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
  }

  const image = imageCheck[0];

  if (image.is_private) {
    if (!authenticatedOwner || authenticatedOwner !== image.owner) {
      return c.json({ code: 'FORBIDDEN', message: 'Image is private' }, 403);
    }
  }

  if (!image.uploaded) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not yet uploaded' }, 404);
  }

  const variantKey = buildCustomVariantKey(customParams);

  if (variantKey.length > 500) {
    return c.json(
      { code: 'INVALID_PARAMS', message: 'Custom parameters too complex' },
      400
    );
  }

  const customVariantR2Key = `${owner}/${album}/${filename}-custom-${variantKey}`;

  const cachedVariant = await getObject(bucket, customVariantR2Key);

  if (!cachedVariant) {
    const customVariantCount = await countCustomVariants(bucket, owner, album, filename);
    if (customVariantCount >= MAX_CUSTOM_VARIANTS_PER_IMAGE) {
      return c.json(
        {
          code: 'VARIANT_LIMIT_EXCEEDED',
          message: `Maximum ${MAX_CUSTOM_VARIANTS_PER_IMAGE} custom variants per image. Please use existing variants or delete old ones.`,
        },
        400
      );
    }

    const clientIp = c.req.header('CF-Connecting-IP') || '0.0.0.0';
    const rateLimit = await checkCustomTransformRateLimit(
      c.env.KV_CACHE,
      clientIp,
      CUSTOM_TRANSFORM_RATE_LIMIT,
      CUSTOM_TRANSFORM_RATE_LIMIT_WINDOW_MS
    );

    if (!rateLimit.allowed) {
      return c.json(
        {
          code: 'RATE_LIMITED',
          message: `Too many custom transformation requests. Maximum ${CUSTOM_TRANSFORM_RATE_LIMIT} new variants per ${CUSTOM_TRANSFORM_RATE_LIMIT_WINDOW_MS / 60000} minute(s).`,
        },
        429
      );
    }

    const originalKey = getOriginalKey(owner, album, filename);
    const originalObject = await getObject(bucket, originalKey);

    if (!originalObject) {
      return c.json({ code: 'NOT_FOUND', message: 'Original image not found' }, 404);
    }

    const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;
    if (contentType === 'image/svg+xml') {
      const bytesTransferred = Number(originalObject.size || 0);
      trackImageServe(c.executionCtx, c.env, {
        owner,
        imageId: image.id,
        variant: `custom-${variantKey}`,
        statusCode: 200,
        bytesTransferred,
        cfIpCountry: c.req.header('CF-IPCountry') || null,
      });

      return new Response(originalObject.body, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': CACHE_CONTROL_IMMUTABLE,
          ETag: originalObject.etag || '',
          [X_VARIANT_STATUS]: 'passthrough',
          ...CORS_HEADERS_CDN,
        },
      });
    }

    const r2CustomDomain = c.env.R2_CUSTOM_DOMAIN;

    if (r2CustomDomain) {
      const r2ImageUrl = `https://${r2CustomDomain}/${originalKey}`;
      const cfOptions = buildCustomCfImageOptions(customParams);

      try {
        const transformedResponse = await fetch(r2ImageUrl, {
          cf: cfOptions as RequestInitCfProperties,
        });

        if (transformedResponse.ok) {
          const cfResized = transformedResponse.headers.get('cf-resized');
          const wasTransformed = cfResized !== null;
          const transformedBody = await transformedResponse.arrayBuffer();

          if (wasTransformed) {
            c.executionCtx.waitUntil(
              bucket.put(customVariantR2Key, transformedBody, {
                httpMetadata: {
                  contentType: transformedResponse.headers.get('Content-Type') || contentType,
                },
              })
            );
          }

          const contentLength = transformedResponse.headers.get('Content-Length');
          const bytesTransferred = contentLength ? parseInt(contentLength, 10) : transformedBody.byteLength;
          trackImageServe(c.executionCtx, c.env, {
            owner,
            imageId: image.id,
            variant: `custom-${variantKey}`,
            statusCode: 200,
            bytesTransferred,
            cfIpCountry: c.req.header('CF-IPCountry') || null,
          });

          return new Response(transformedBody, {
            headers: {
              'Content-Type': transformedResponse.headers.get('Content-Type') || contentType,
              'Cache-Control': CACHE_CONTROL_IMMUTABLE,
              ETag: transformedResponse.headers.get('ETag') || '',
              [X_VARIANT_STATUS]: wasTransformed ? 'transformed' : 'passthrough',
              ...(cfResized ? { 'X-CF-Resized': cfResized } : {}),
              ...CORS_HEADERS_CDN,
            },
          });
        }
      } catch (error) {
        const logger = getLogger(c);
        logger.warn('Custom transform failed, falling back to original', {
          owner,
          album,
          filename,
          variantKey,
          error,
        });
      }
    }

    const bytesTransferred = Number(originalObject.size || 0);
    trackImageServe(c.executionCtx, c.env, {
      owner,
      imageId: image.id,
      variant: `custom-${variantKey}`,
      statusCode: 200,
      bytesTransferred,
      cfIpCountry: c.req.header('CF-IPCountry') || null,
    });

    return new Response(originalObject.body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': CACHE_CONTROL_IMMUTABLE,
        ETag: originalObject.etag || '',
        [X_VARIANT_STATUS]: 'original',
        ...CORS_HEADERS_CDN,
      },
    });
  }

  const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;
  const logger = getLogger(c);
  db.update(images)
    .set({ last_accessed_at: now() })
    .where(eq(images.id, image.id))
    .run()
    .catch((error) => {
      logger.warn('Failed to update last_accessed_at', { imageId: image.id, error });
    });

  const bytesTransferred = Number(cachedVariant.size || 0);
  trackImageServe(c.executionCtx, c.env, {
    owner,
    imageId: image.id,
    variant: `custom-${variantKey}`,
    statusCode: 200,
    bytesTransferred,
    cfIpCountry: c.req.header('CF-IPCountry') || null,
  });

  return new Response(cachedVariant.body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': CACHE_CONTROL_IMMUTABLE,
      ETag: cachedVariant.etag || '',
      'Content-Disposition': CONTENT_DISPOSITION_INLINE,
      [X_IMAGE_ID]: image.id,
      ...CORS_HEADERS_CDN,
    },
  });
}
