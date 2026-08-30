/**
 * CDN Custom Transform Serving
 * Handles serving images with custom transformation parameters
 */

import type { RequestInitCfProperties } from '@cloudflare/workers-types';
import { images } from '@database';
import { eq } from 'drizzle-orm';
import {
  CACHE_CONTROL_IMMUTABLE,
  CACHE_CONTROL_VARIANT_PENDING,
  CORS_HEADERS_CDN,
  DEFAULT_IMAGE_MIME_TYPE,
  X_VARIANT_STATUS,
  X_IMAGE_ID,
  CONTENT_DISPOSITION_INLINE,
  CUSTOM_TRANSFORM_RATE_LIMIT,
  CUSTOM_TRANSFORM_RATE_LIMIT_WINDOW_MS,
  MAX_CUSTOM_VARIANTS_PER_IMAGE,
  VALID_IMAGE_FORMATS,
  isValidImageFormat,
  type CustomTransformParams,
  type UrlSafeImageFormat,
  buildCustomVariantKey,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { now } from '@pixflare/shared/utils';
import { getDb } from '@/lib/db';
import { canAccessPremiumFeature, getPremiumFeatureErrorMessage } from '@/lib/feature-access';
import { checkCustomTransformRateLimit } from '@/lib/rate-limit';
import { extractSafeClientHeaders } from '@/lib/request-utils';
import { getObject, getOriginalKey } from '@/lib/storage';
import { buildCustomCfImageOptions } from '@/lib/variants';
import { getLogger } from '@/middleware/logging';
import {
  getAuthenticatedOwner,
  getCountry,
  trackImageServe,
  countCustomVariants,
  getSvgSecurityHeaders,
  type WaitUntilContext,
} from './helpers';
import { lookupImageByPath, isPrivateImage } from './image-lookup';

interface CustomTransformContext {
  req: { header: (name: string) => string | undefined; url: string; raw: { cf?: unknown } };
  env: Env;
  json: (data: unknown, status: number) => Response;
  executionCtx: WaitUntilContext;
}

export async function serveImageWithCustomTransform(
  c: CustomTransformContext,
  owner: string,
  album: string,
  filename: string,
  customParams: CustomTransformParams,
  requestedFormatFromUrl?: UrlSafeImageFormat | null
): Promise<Response> {
  const db = getDb(c.env.DB);
  const bucket = c.env.R2_BUCKET;

  const authenticatedOwner = await getAuthenticatedOwner(c);

  const lookup = await lookupImageByPath(db, owner, album, filename);

  if (!lookup.found) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
  }

  if (lookup.deleted) {
    return c.json({ code: 'GONE', message: 'Image has been deleted' }, 410);
  }

  // Explicit null check for safety
  if (!lookup.image) {
    return c.json({ code: 'INTERNAL_ERROR', message: 'Image data missing' }, 500);
  }

  const image = lookup.image;

  // Determine final format: query param ?f= takes precedence over URL extension
  const formatFromLookup = lookup.requestedFormat || requestedFormatFromUrl;
  const finalFormat = customParams.f || formatFromLookup;

  // Validate format is in URL whitelist (prevent json/svg injection via ?f=)
  // Allow 'auto' as special case for format negotiation
  if (finalFormat && finalFormat !== 'auto' && !isValidImageFormat(finalFormat)) {
    return c.json(
      {
        code: 'INVALID_FORMAT',
        message: 'Format not supported for URL-based conversion',
        allowed: [...VALID_IMAGE_FORMATS, 'auto'],
      },
      400
    );
  }

  // Block format conversion for encrypted images
  // 'auto' is not considered a forced conversion (browser decides via Accept header)
  if (image.is_encrypted === 1 && finalFormat && finalFormat !== 'auto') {
    return c.json(
      {
        code: 'BAD_REQUEST',
        message: 'Format conversion is not supported for encrypted images',
      },
      400
    );
  }

  if (isPrivateImage(image)) {
    if (!authenticatedOwner || authenticatedOwner !== image.owner) {
      return c.json({ code: 'FORBIDDEN', message: 'Image is private' }, 403);
    }
  }

  if (!image.uploaded) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not yet uploaded' }, 404);
  }

  // Check if user has access to custom variants (paid plan required)
  const userStmt = c.env.DB.prepare('SELECT plan_tier FROM users WHERE owner = ?');
  const user = await userStmt.bind(image.owner).first<{ plan_tier: string }>();

  if (!user || !canAccessPremiumFeature(user.plan_tier, c.env)) {
    return c.json(
      {
        code: 'PAYMENT_REQUIRED',
        message: getPremiumFeatureErrorMessage('Custom image variants'),
        upgrade_url: '/app/settings/usage',
      },
      402
    );
  }

  const variantKey = buildCustomVariantKey(customParams);

  if (variantKey.length > 500) {
    return c.json({ code: 'INVALID_PARAMS', message: 'Custom parameters too complex' }, 400);
  }

  const customVariantR2Key = `${image.owner}/${image.album_slug}/${image.filename}-custom-${variantKey}`;

  const cachedVariant = await getObject(bucket, customVariantR2Key);

  if (!cachedVariant) {
    const customVariantCount = await countCustomVariants(
      bucket,
      image.owner,
      image.album_slug,
      image.filename
    );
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

    const originalKey = getOriginalKey(image.owner, image.album_slug, image.filename);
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
        cfIpCountry: getCountry(c),
        referrer: c.req.header('Referer') || null,
        requestedFormat: finalFormat || null,
      });

      return new Response(originalObject.body, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': CACHE_CONTROL_IMMUTABLE,
          ETag: originalObject.etag || '',
          [X_VARIANT_STATUS]: 'passthrough',
          ...getSvgSecurityHeaders(contentType),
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
          headers: extractSafeClientHeaders(c),
          signal: AbortSignal.timeout(30000), // 30s timeout for CF Image Resizing
        });

        if (!transformedResponse.ok) {
          // CF Image Resizing returned error status - log and fallback to original
          const errorBody = await transformedResponse
            .text()
            .catch(() => 'Unable to read error body');
          const logger = getLogger(c);
          logger.error(
            'Custom transform failed - CF returned error status',
            new Error(`CF Image Resizing HTTP ${transformedResponse.status}`),
            {
              owner,
              album,
              filename,
              variantKey,
              status: transformedResponse.status,
              statusText: transformedResponse.statusText,
              errorBody,
            }
          );
          // Fall through to serve original
        } else if (transformedResponse.ok) {
          const cfResized = transformedResponse.headers.get('cf-resized');
          const wasTransformed = cfResized !== null;
          const transformedBody = await transformedResponse.arrayBuffer();

          // PASSTHROUGH: If no transformation occurred and format requested, apply format-only conversion
          if (!wasTransformed && finalFormat && r2CustomDomain) {
            const { formatMatches } = await import('@/lib/variants');
            const originalContentType =
              transformedResponse.headers.get('Content-Type') || contentType;

            if (!formatMatches(originalContentType, finalFormat as UrlSafeImageFormat)) {
              const logger = getLogger(c);
              logger.debug(
                'Custom transform passthrough detected with format mismatch - applying format-only conversion',
                {
                  imageId: image.id,
                  variantKey,
                  originalContentType,
                  requestedFormat: finalFormat,
                }
              );

              const originalKey = getOriginalKey(image.owner, image.album_slug, image.filename);
              const r2ImageUrl = `https://${r2CustomDomain}/${originalKey}`;

              const { buildCustomCfImageOptions } = await import('@/lib/variants');
              const formatOnlyParams = { ...customParams, f: finalFormat };
              const cfOptions = buildCustomCfImageOptions(formatOnlyParams);

              const { applyFormatConversion } = await import('@/routes/cdn/core-serving');
              const ctx = {
                c,
                image,
                db,
                bucket,
                owner,
                album: image.album_slug,
                filename: image.filename,
                finalFormat: finalFormat as UrlSafeImageFormat,
              } as any;
              const converted = await applyFormatConversion(
                ctx,
                r2ImageUrl,
                finalFormat as UrlSafeImageFormat,
                undefined,
                cfOptions as any
              );

              if (converted) {
                c.executionCtx.waitUntil(
                  bucket.put(customVariantR2Key, converted.body, {
                    httpMetadata: {
                      contentType: converted.contentType,
                    },
                  })
                );

                trackImageServe(c.executionCtx, c.env, {
                  owner,
                  imageId: image.id,
                  variant: `custom-${variantKey}`,
                  statusCode: 200,
                  bytesTransferred: converted.body.byteLength,
                  cfIpCountry: getCountry(c),
                  referrer: c.req.header('Referer') || null,
                  requestedFormat: finalFormat,
                });

                return new Response(converted.body, {
                  headers: {
                    'Content-Type': converted.contentType,
                    'Cache-Control': CACHE_CONTROL_IMMUTABLE,
                    ETag: converted.etag,
                    [X_VARIANT_STATUS]: 'passthrough-format-converted',
                    ...CORS_HEADERS_CDN,
                  },
                });
              }
            }
          }

          // Only cache to R2 if transformation actually occurred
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
          const bytesTransferred = contentLength
            ? parseInt(contentLength, 10)
            : transformedBody.byteLength;
          trackImageServe(c.executionCtx, c.env, {
            owner,
            imageId: image.id,
            variant: `custom-${variantKey}`,
            statusCode: 200,
            bytesTransferred,
            cfIpCountry: getCountry(c),
            referrer: c.req.header('Referer') || null,
            requestedFormat: finalFormat || null,
          });

          // Use short-lived cache header when transformation didn't occour
          const cacheControl = wasTransformed
            ? CACHE_CONTROL_IMMUTABLE
            : CACHE_CONTROL_VARIANT_PENDING;

          return new Response(transformedBody, {
            headers: {
              'Content-Type': transformedResponse.headers.get('Content-Type') || contentType,
              'Cache-Control': cacheControl,
              ETag: transformedResponse.headers.get('ETag') || '',
              [X_VARIANT_STATUS]: wasTransformed ? 'transformed' : 'generating',
              ...(cfResized ? { 'X-CF-Resized': cfResized } : {}),
              ...CORS_HEADERS_CDN,
            },
          });
        }
      } catch (error) {
        const logger = getLogger(c);
        logger.warn(
          'Custom transform fetch failed (timeout or network error), falling back to original',
          {
            owner,
            album,
            filename,
            variantKey,
            error,
          }
        );
      }
    }

    // R2 custom domain not configured or transformation failed. Use short-lived cache to allow retry
    const bytesTransferred = Number(originalObject.size || 0);
    trackImageServe(c.executionCtx, c.env, {
      owner,
      imageId: image.id,
      variant: `custom-${variantKey}`,
      statusCode: 200,
      bytesTransferred,
      cfIpCountry: getCountry(c),
      referrer: c.req.header('Referer') || null,
      requestedFormat: finalFormat || null,
    });

    // Use short-lived cache when serving original as fallback,
    // to prevent caching the full - size img at transform URL forever
    return new Response(originalObject.body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': CACHE_CONTROL_VARIANT_PENDING,
        ETag: originalObject.etag || '',
        [X_VARIANT_STATUS]: 'generating',
        ...getSvgSecurityHeaders(contentType),
        ...CORS_HEADERS_CDN,
      },
    });
  }

  // Cached variant exists - serve it
  const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;
  const logger = getLogger(c);
  c.executionCtx.waitUntil(
    db
      .update(images)
      .set({ last_accessed_at: now() })
      .where(eq(images.id, image.id))
      .run()
      .catch((error) => {
        logger.warn('Failed to update last_accessed_at', { imageId: image.id, error });
      })
  );

  const bytesTransferred = Number(cachedVariant.size || 0);
  trackImageServe(c.executionCtx, c.env, {
    owner,
    imageId: image.id,
    variant: `custom-${variantKey}`,
    statusCode: 200,
    bytesTransferred,
    cfIpCountry: getCountry(c),
    referrer: c.req.header('Referer') || null,
    requestedFormat: finalFormat || null,
  });

  return new Response(cachedVariant.body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': CACHE_CONTROL_IMMUTABLE,
      ETag: cachedVariant.etag || '',
      'Content-Disposition': CONTENT_DISPOSITION_INLINE,
      ...getSvgSecurityHeaders(contentType),
      [X_IMAGE_ID]: image.id,
      ...CORS_HEADERS_CDN,
    },
  });
}
