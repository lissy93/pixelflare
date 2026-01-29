/**
 * CDN Core Image Serving
 * Main logic for serving images and variants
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
  RATE_LIMIT_CDN_MAX,
  RATE_LIMIT_WINDOW_MS,
  type VariantPreset,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { now } from '@pixflare/shared/utils';
import { serveEncryptedImage } from './encryption';
import { getAuthenticatedOwner, trackImageServe } from './helpers';
import { lookupImageByPath } from './image-lookup';
import { getDb } from '@/lib/db';
import { enqueueVariantGeneration } from '@/lib/queue';
import { checkCdnRateLimit } from '@/lib/rate-limit';
import { getObject, getVariantKey, getOriginalKey } from '@/lib/storage';
import { shouldGenerateVariant, buildCfImageOptions } from '@/lib/variants';
import { getLogger } from '@/middleware/logging';

interface CoreServingContext {
  req: { header: (name: string) => string | undefined; url: string };
  env: Env;
  json: (data: unknown, status: number) => Response;
  executionCtx: ExecutionContext;
}

export async function serveImage(
  c: CoreServingContext,
  owner: string,
  album: string,
  filename: string,
  variant: VariantPreset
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

  const image = lookup.image!;

  if (image.is_private) {
    if (!authenticatedOwner || authenticatedOwner !== image.owner) {
      return c.json({ code: 'FORBIDDEN', message: 'Image is private' }, 403);
    }
  }

  if (!image.uploaded) {
    // AUTO-COMPLETE: Check if file exists in R2 despite uploaded=0
    // This handles edge cases where upload succeeded but /complete endpoint wasn't called
    // (e.g., browser closed, network failure during completion call)

    // Use cache if available to avoid repeated R2 HEAD requests for same image
    // If KV is not available, we skip caching but still perform auto-complete
    const cacheKey = `autocomplete:${image.id}`;
    const kvCache = c.env.KV_CACHE;
    const cached = kvCache ? await kvCache.get(cacheKey) : null;

    if (!cached) {
      // Not in cache (or cache unavailable) - check R2
      const originalKey = getOriginalKey(image.owner, image.album_slug, image.filename);
      const fileExists = await bucket.head(originalKey);

      if (fileExists) {
        // File exists! Auto-complete in background (fire-and-forget)
        const logger = getLogger(c);
        logger.info('CDN auto-completing uploaded=0 image (file exists in R2)', {
          imageId: image.id,
          owner: image.owner,
          filename: image.filename,
        });

        // Execute auto-complete in background using waitUntil
        c.executionCtx.waitUntil(
          (async () => {
            try {
              // Mark as uploaded
              const { markImageAsUploaded } = await import('@/services/images/mutations');
              await markImageAsUploaded(db, image.id, c.env, image.owner);

              // Enqueue variant generation
              const { VARIANT_PRESETS } = await import('@pixflare/config');
              const { enqueueVariantGenerationBatch } = await import('@/lib/queue');

              if (c.env.VARIANT_QUEUE) {
                await enqueueVariantGenerationBatch(
                  c.env.VARIANT_QUEUE,
                  image.id,
                  image.owner,
                  image.album_slug,
                  image.filename,
                  [...VARIANT_PRESETS].filter((v) => v !== 'original')
                );
              }

              logger.info('CDN auto-complete successful', { imageId: image.id });
            } catch (err) {
              logger.error('CDN auto-complete failed', err, { imageId: image.id });
            }
          })()
        );

        // Cache the fact that we've attempted auto-complete (5 minute TTL)
        // This prevents repeated attempts for the same image
        if (kvCache) {
          await kvCache.put(cacheKey, '1', { expirationTtl: 300 });
        }

        // Continue serving the image (don't wait for completion)
        // The uploaded flag will be set shortly, and variants will be generated
      } else {
        // File doesn't exist - truly not uploaded yet
        return c.json({ code: 'NOT_FOUND', message: 'Image not yet uploaded' }, 404);
      }
    }
    // If cached, we've already attempted auto-complete - continue serving
  }

  if (image.is_encrypted === 1) {
    const url = new URL(c.req.url);
    const accessToken = url.searchParams.get('t');

    if (!accessToken) {
      return c.json(
        { code: 'UNAUTHORIZED', message: 'Access token required for encrypted image' },
        401
      );
    }

    const r2Key =
      variant === 'original'
        ? getOriginalKey(owner, album, filename)
        : getVariantKey(owner, album, filename, variant);

    return await serveEncryptedImage(c, image, r2Key, variant, accessToken);
  }

  if (variant === 'original') {
    const originalKey = getOriginalKey(owner, album, filename);
    const originalObject = await getObject(bucket, originalKey);

    if (!originalObject) {
      // Runtime healing: If database says uploaded=1 but R2 file is missing, mark for cleanup
      if (image.uploaded === 1) {
        const logger = getLogger(c);
        logger.warn('Runtime storage inconsistency detected: uploaded=1 but R2 file missing', {
          imageId: image.id,
          owner,
          album,
          filename,
          r2Key: originalKey,
        });

        // Mark as uploaded=0 so cleanup job can handle it (auto-heal or delete after 24h)
        c.executionCtx.waitUntil(
          (async () => {
            try {
              const { getDb } = await import('@/lib/db');
              const { images: imagesTable } = await import('@database');
              const { eq } = await import('drizzle-orm');

              const db = getDb(c.env.DB);
              await db
                .update(imagesTable)
                .set({
                  uploaded: 0,
                  updated_at: new Date().toISOString(),
                })
                .where(eq(imagesTable.id, image.id));

              logger.info('Marked inconsistent image as uploaded=0 for cleanup job to process', {
                imageId: image.id,
                action: 'runtime_healing',
              });
            } catch (error) {
              logger.error('Failed to mark inconsistent image for cleanup', error, {
                imageId: image.id,
              });
            }
          })()
        );

        // Return 503 (Service Unavailable) instead of 404 to indicate temporary issue
        return c.json(
          {
            code: 'TEMPORARILY_UNAVAILABLE',
            message:
              'Image is temporarily unavailable. The issue has been detected and will be resolved automatically.',
          },
          503
        );
      }

      return c.json({ code: 'NOT_FOUND', message: 'Original image not found' }, 404);
    }

    const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;
    const bytesTransferred = Number(originalObject.size || 0);

    trackImageServe(c.executionCtx, c.env, {
      owner,
      imageId: image.id,
      variant: 'original',
      statusCode: 200,
      bytesTransferred,
      cfIpCountry: c.req.header('CF-IPCountry') || null,
      referrer: c.req.header('Referer') || null,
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

  const variantKey = getVariantKey(owner, album, filename, variant);
  const variantObject = await getObject(bucket, variantKey);

  if (!variantObject) {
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

    const originalKey = getOriginalKey(owner, album, filename);
    const originalObject = await getObject(bucket, originalKey);

    if (!originalObject) {
      // Runtime healing: If database says uploaded=1 but R2 file is missing, mark for cleanup
      if (image.uploaded === 1) {
        const logger = getLogger(c);
        logger.warn(
          'Runtime storage inconsistency detected: uploaded=1 but R2 file missing (variant request)',
          {
            imageId: image.id,
            owner,
            album,
            filename,
            variant,
            r2Key: originalKey,
          }
        );

        // Mark as uploaded=0 so cleanup job can handle it (auto-heal or delete after 24h)
        c.executionCtx.waitUntil(
          (async () => {
            try {
              const { getDb } = await import('@/lib/db');
              const { images: imagesTable } = await import('@database');
              const { eq } = await import('drizzle-orm');

              const db = getDb(c.env.DB);
              await db
                .update(imagesTable)
                .set({
                  uploaded: 0,
                  updated_at: new Date().toISOString(),
                })
                .where(eq(imagesTable.id, image.id));

              logger.info('Marked inconsistent image as uploaded=0 for cleanup job to process', {
                imageId: image.id,
                action: 'runtime_healing',
              });
            } catch (error) {
              logger.error('Failed to mark inconsistent image for cleanup', error, {
                imageId: image.id,
              });
            }
          })()
        );

        // Return 503 (Service Unavailable) instead of 404 to indicate temporary issue
        return c.json(
          {
            code: 'TEMPORARILY_UNAVAILABLE',
            message:
              'Image is temporarily unavailable. The issue has been detected and will be resolved automatically.',
          },
          503
        );
      }

      return c.json({ code: 'NOT_FOUND', message: 'Original image not found' }, 404);
    }

    const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;
    if (!shouldGenerateVariant(contentType, variant)) {
      const bytesTransferred = Number(originalObject.size || 0);
      trackImageServe(c.executionCtx, c.env, {
        owner,
        imageId: image.id,
        variant: '',
        statusCode: 200,
        bytesTransferred,
        cfIpCountry: c.req.header('CF-IPCountry') || null,
        referrer: c.req.header('Referer') || null,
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

    const r2CustomDomain = c.env.R2_CUSTOM_DOMAIN;

    if (r2CustomDomain) {
      const r2ImageUrl = `https://${r2CustomDomain}/${originalKey}`;
      const cfOptions = buildCfImageOptions(variant);

      try {
        const transformedResponse = await fetch(r2ImageUrl, {
          cf: cfOptions as RequestInitCfProperties,
        });

        if (transformedResponse.ok) {
          const cfResized = transformedResponse.headers.get('cf-resized');
          const wasTransformed = cfResized !== null;

          if (wasTransformed) {
            // Only buffer the response when we need to cache it
            const transformedBody = await transformedResponse.arrayBuffer();
            const logger = getLogger(c);

            // Cache the transformed variant immediately to R2 (like custom variants)
            c.executionCtx.waitUntil(
              (async () => {
                try {
                  await bucket.put(variantKey, transformedBody, {
                    httpMetadata: {
                      contentType: transformedResponse.headers.get('Content-Type') || contentType,
                    },
                    customMetadata: {
                      variant,
                      imageId: image.id,
                      originalKey,
                    },
                  });
                  logger.info('Variant cached to R2', {
                    imageId: image.id,
                    variant,
                    key: variantKey,
                  });
                } catch (error) {
                  logger.error('Failed to cache variant to R2', error, {
                    imageId: image.id,
                    variant,
                    key: variantKey,
                  });
                }
              })()
            );

            // Enqueue for DB update (variants_ready field) and AI classification
            if (c.env.VARIANT_QUEUE) {
              enqueueVariantGeneration(
                c.env.VARIANT_QUEUE,
                image.id,
                owner,
                album,
                filename,
                variant
              ).catch((error) => {
                logger.warn('Failed to enqueue variant generation for DB update', {
                  imageId: image.id,
                  variant,
                  error: error instanceof Error ? error.message : String(error),
                });
              });
            }

            trackImageServe(c.executionCtx, c.env, {
              owner,
              imageId: image.id,
              variant,
              statusCode: 200,
              bytesTransferred: transformedBody.byteLength,
              cfIpCountry: c.req.header('CF-IPCountry') || null,
              referrer: c.req.header('Referer') || null,
            });

            return new Response(transformedBody, {
              headers: {
                'Content-Type': transformedResponse.headers.get('Content-Type') || contentType,
                'Cache-Control': CACHE_CONTROL_IMMUTABLE,
                ETag: transformedResponse.headers.get('ETag') || '',
                [X_VARIANT_STATUS]: 'transformed',
                ...(cfResized ? { 'X-CF-Resized': cfResized } : {}),
                ...CORS_HEADERS_CDN,
              },
            });
          }

          // Not transformed (passthrough) - CF Image Resizing did not transform the image
          // This can happen when:
          // - Image is already smaller than requested size
          // - Cloudflare service issues or timeouts
          // - Image format doesn't support transformation
          //
          // CRITICAL: We MUST NOT cache this response with immutable headers,
          // as it would cache the full-size original at the variant URL forever.
          // Instead, use short-lived cache and enqueue for proper variant generation.
          const contentLength = transformedResponse.headers.get('Content-Length');
          const bytesTransferred = contentLength ? parseInt(contentLength, 10) : 0;
          const logger = getLogger(c);

          // Enqueue variant generation for proper async processing
          if (c.env.VARIANT_QUEUE) {
            enqueueVariantGeneration(
              c.env.VARIANT_QUEUE,
              image.id,
              owner,
              album,
              filename,
              variant
            ).catch((error) => {
              logger.warn('Failed to enqueue variant generation (passthrough path)', {
                imageId: image.id,
                variant,
                error: error instanceof Error ? error.message : String(error),
              });
            });
          }

          logger.info('CF Image Resizing did not transform - serving original with pending cache', {
            imageId: image.id,
            variant,
            contentLength: bytesTransferred,
          });

          trackImageServe(c.executionCtx, c.env, {
            owner,
            imageId: image.id,
            variant: '',
            statusCode: 200,
            bytesTransferred,
            cfIpCountry: c.req.header('CF-IPCountry') || null,
            referrer: c.req.header('Referer') || null,
          });

          // Return original with short-lived cache (e.g. 1 hour), then client will refetch and get properly generated variant
          return new Response(transformedResponse.body, {
            headers: {
              'Content-Type': transformedResponse.headers.get('Content-Type') || contentType,
              'Cache-Control': CACHE_CONTROL_VARIANT_PENDING,
              ETag: transformedResponse.headers.get('ETag') || '',
              [X_VARIANT_STATUS]: 'generating',
              ...CORS_HEADERS_CDN,
            },
          });
        }
      } catch (error) {
        const logger = getLogger(c);
        logger.warn('CF Image Resizing failed, falling back to original', {
          owner,
          album,
          filename,
          variant,
          error: error instanceof Error ? error.message : String(error),
        });
        /* Fall through to serve original */
      }
    }

    // Fallback: When R2 custom domain is not configured or transformation failed
    // Enqueue variant generation and serve original with appropriate cache headers
    let variantStatus = 'original';
    if (c.env.VARIANT_QUEUE) {
      const logger = getLogger(c);
      enqueueVariantGeneration(
        c.env.VARIANT_QUEUE,
        image.id,
        owner,
        album,
        filename,
        variant
      ).catch((error) => {
        logger.warn('Failed to enqueue variant generation (fallback path)', {
          imageId: image.id,
          variant,
          error: error instanceof Error ? error.message : String(error),
        });
      });
      variantStatus = 'generating';
    }

    const bytesTransferred = Number(originalObject.size || 0);
    trackImageServe(c.executionCtx, c.env, {
      owner,
      imageId: image.id,
      variant: '',
      statusCode: 200,
      bytesTransferred,
      cfIpCountry: c.req.header('CF-IPCountry') || null,
      referrer: c.req.header('Referer') || null,
    });

    // Use short-lived cache when serving original as fallback,
    // to prevent caching the full - sized image while resize transformation is still taking place
    return new Response(originalObject.body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': CACHE_CONTROL_VARIANT_PENDING,
        ETag: originalObject.etag || '',
        [X_VARIANT_STATUS]: variantStatus,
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

  const bytesTransferred = Number(variantObject.size || 0);
  trackImageServe(c.executionCtx, c.env, {
    owner,
    imageId: image.id,
    variant,
    statusCode: 200,
    bytesTransferred,
    cfIpCountry: c.req.header('CF-IPCountry') || null,
    referrer: c.req.header('Referer') || null,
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
