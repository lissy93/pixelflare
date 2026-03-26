/**
 * CDN Core Image Serving
 * Main logic for serving images, along with variants (sizes, formats, etc)
 */

import type { RequestInitCfProperties, R2Bucket } from '@cloudflare/workers-types';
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
  VALID_IMAGE_FORMATS,
  AUTO_COMPLETE_LOCK_TTL_SEC,
  AUTO_COMPLETE_RETRY_DELAY_MS,
  METADATA_REFRESH_RETRY_COUNT,
  METADATA_REFRESH_RETRY_DELAY_MS,
  LAST_ACCESSED_THROTTLE_TTL_SEC,
  getContentTypeForFormat,
  mapToCloudflareFormat,
  type VariantPreset,
  type UrlSafeImageFormat,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { now } from '@pixflare/shared/utils';
import { serveEncryptedImage } from './encryption';
import {
  getAuthenticatedOwner,
  trackImageServe,
  normalizeImageFormat,
  getSvgSecurityHeaders,
} from './helpers';
import { lookupImageByPath, type ImageRecord } from './image-lookup';
import type { Database } from '@/lib/db';
import { getDb } from '@/lib/db';
import { enqueueVariantGeneration } from '@/lib/queue';
import { checkCdnRateLimit } from '@/lib/rate-limit';
import { extractSafeClientHeaders } from '@/lib/request-utils';
import { getObject, getVariantKey, getOriginalKey } from '@/lib/storage';
import { shouldGenerateVariant, buildCfImageOptions } from '@/lib/variants';
import { getLogger } from '@/middleware/logging';

export interface CoreServingContext {
  req: { header: (name: string) => string | undefined; url: string };
  env: Env;
  json: (data: unknown, status: number) => Response;
  executionCtx: ExecutionContext;
}

/**
 * Internal context that flows through the serving pipeline
 */
interface ServingPipelineContext {
  c: CoreServingContext;
  image: ImageRecord;
  finalFormat: UrlSafeImageFormat | null;
  authenticatedOwner: string | null;
  db: Database;
  bucket: R2Bucket;
  owner: string;
  album: string;
  filename: string;
}

// ============================================================================
// VALIDATION & SETUP
// ============================================================================

/**
 * Validate and resolve format from multiple sources
 * Precedence is query param ?f= > lookup.requestedFormat > requestedFormatFromUrl
 */
function resolveRequestedFormat(
  c: CoreServingContext,
  requestedFormatFromUrl: UrlSafeImageFormat | null | undefined,
  lookupRequestedFormat: UrlSafeImageFormat | null | undefined
): { format: UrlSafeImageFormat | null; error?: Response } {
  const url = new URL(c.req.url);
  const formatQueryParam = url.searchParams.get('f');

  let formatFromQueryParam: UrlSafeImageFormat | null = null;
  if (formatQueryParam) {
    // Normalize and validate format (handles jpg -> jpeg, case normalization, etc.)
    formatFromQueryParam = normalizeImageFormat(formatQueryParam);

    if (!formatFromQueryParam) {
      return {
        format: null,
        error: c.json(
          {
            code: 'INVALID_FORMAT',
            message: 'Invalid image format in query parameter',
            allowed: VALID_IMAGE_FORMATS,
          },
          400
        ),
      };
    }
  }

  // Determine final requested format: query param > lookup > URL parameter
  // And normalize all sources for consistent cache key construction
  const finalFormat =
    formatFromQueryParam ||
    (lookupRequestedFormat ? normalizeImageFormat(lookupRequestedFormat) : null) ||
    (requestedFormatFromUrl ? normalizeImageFormat(requestedFormatFromUrl) : null) ||
    null;

  // Validate format is in whitelist (defense in depth)
  if (finalFormat && !VALID_IMAGE_FORMATS.includes(finalFormat)) {
    return {
      format: null,
      error: c.json(
        {
          code: 'INVALID_FORMAT',
          message: 'Invalid image format requested',
          allowed: VALID_IMAGE_FORMATS,
        },
        400
      ),
    };
  }

  return { format: finalFormat };
}

/**
 * Validate image access permissions and format compatibility
 * Performs lazy authentication only when needed (for private images)
 */
async function validateImageAccess(
  c: CoreServingContext,
  image: ImageRecord,
  finalFormat: UrlSafeImageFormat | null
): Promise<{ error: Response | null; authenticatedOwner: string | null }> {
  // Block format conversion for encrypted images
  if (image.is_encrypted === 1 && finalFormat) {
    return {
      error: c.json(
        {
          code: 'BAD_REQUEST',
          message: 'Format conversion is not supported for encrypted images',
        },
        400
      ),
      authenticatedOwner: null,
    };
  }

  // Lazy authentication - only check auth for private images
  let authenticatedOwner: string | null = null;
  if (image.is_private) {
    authenticatedOwner = await getAuthenticatedOwner(c);
    if (!authenticatedOwner || authenticatedOwner !== image.owner) {
      return {
        error: c.json({ code: 'FORBIDDEN', message: 'Image is private' }, 403),
        authenticatedOwner: null,
      };
    }
  }

  return { error: null, authenticatedOwner };
}

/**
 * Validate and prepare image request
 * Returns error Response or pipeline context for further processing
 */
async function validateAndSetupImageRequest(
  c: CoreServingContext,
  owner: string,
  album: string,
  filename: string,
  requestedFormatFromUrl?: UrlSafeImageFormat | null
): Promise<Response | ServingPipelineContext> {
  const db = getDb(c.env.DB);
  const bucket = c.env.R2_BUCKET;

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

  // Resolve format from all sources with proper precedence
  const { format: finalFormat, error: formatError } = resolveRequestedFormat(
    c,
    requestedFormatFromUrl,
    lookup.requestedFormat
  );

  if (formatError) {
    return formatError;
  }

  // Note: PNG is not supported as a conversion target by Cloudflare Image Resizing.
  // When PNG conversion is requested, CF will fall back to JPEG (similar to AVIF fallback).
  // We allow the request to proceed and let CF handle the fallback gracefully,
  // logging the format mismatch for debugging.

  // Validate access permissions (with lazy authentication)
  const { error: accessError, authenticatedOwner } = await validateImageAccess(
    c,
    image,
    finalFormat
  );
  if (accessError) {
    return accessError;
  }

  return {
    c,
    image,
    finalFormat,
    authenticatedOwner,
    db,
    bucket,
    owner,
    album,
    filename,
  };
}

// ============================================================================
// AUTO-COMPLETION & RUNTIME HEALING
// ============================================================================

/**
 * Handle incomplete upload auto-completion
 * Returns true if should continue serving, false if 404 should be returned
 */
/**
 * Acquire KV lock for auto-complete operation to prevent duplicate processing
 */
async function acquireAutoCompleteLock(
  kvCache: any,
  imageId: string,
  ttlSeconds: number = 60
): Promise<boolean> {
  if (!kvCache) return true;

  const lockKey = `autocomplete:lock:${imageId}`;
  const existing = await kvCache.get(lockKey);

  if (existing) {
    return false;
  }

  await kvCache.put(lockKey, '1', { expirationTtl: ttlSeconds });
  return true;
}

async function handleIncompleteUpload(ctx: ServingPipelineContext): Promise<boolean> {
  const { c, image, bucket } = ctx;

  // AUTO-COMPLETE: Check if file exists in R2 despite uploaded=0
  // Handles edge cases where upload succeeded but /complete endpoint wasn't called
  // Use cache to avoid repeated R2 HEAD requests for same image
  const cacheKey = `autocomplete:${image.id}`;
  const kvCache = c.env.KV_CACHE;
  const cached = kvCache ? await kvCache.get(cacheKey) : null;

  if (!cached) {
    const originalKey = getOriginalKey(image.owner, image.album_slug, image.filename);
    const fileExists = await bucket.head(originalKey);

    if (fileExists) {
      const lockAcquired = await acquireAutoCompleteLock(
        kvCache,
        image.id,
        AUTO_COMPLETE_LOCK_TTL_SEC
      );

      if (!lockAcquired) {
        await new Promise((resolve) => setTimeout(resolve, AUTO_COMPLETE_RETRY_DELAY_MS));
        return true;
      }

      const logger = getLogger(c);
      logger.info('CDN auto-completing uploaded=0 image (file exists in R2)', {
        imageId: image.id,
        owner: image.owner,
        filename: image.filename,
      });

      c.executionCtx.waitUntil(
        (async () => {
          try {
            const { markImageAsUploaded } = await import('@/services/images/mutations');
            await markImageAsUploaded(ctx.db, image.id, c.env, image.owner);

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

      // Cache auto-complete attempt to prevent repeated R2 checks
      if (kvCache) {
        await kvCache.put(cacheKey, '1', { expirationTtl: 300 });
      }

      return true;
    } else {
      return false;
    }
  }
  return true;
}

/**
 * Mark image for runtime healing when storage inconsistency is detected
 * Returns 503 response to indicate temporary unavailability
 */
async function healStorageInconsistency(
  ctx: ServingPipelineContext,
  r2Key: string,
  variant?: VariantPreset
): Promise<Response> {
  const { c, image, owner, album, filename } = ctx;
  const logger = getLogger(c);

  const context = variant ? `(variant request: ${variant})` : '';
  logger.warn(`Runtime storage inconsistency detected: uploaded=1 but R2 file missing ${context}`, {
    imageId: image.id,
    owner,
    album,
    filename,
    variant,
    r2Key,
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

// ============================================================================
// FORMAT CONVERSION UTILITIES
// ============================================================================

/**
 * Apply format conversion using Cloudflare Image Resizing
 * Returns converted body or null if conversion failed
 */
export async function applyFormatConversion(
  ctx: ServingPipelineContext,
  r2ImageUrl: string,
  format: UrlSafeImageFormat,
  variantPreset?: VariantPreset,
  customCfOptions?: RequestInit['cf']
): Promise<{ body: ArrayBuffer; contentType: string; etag: string } | null> {
  const { image } = ctx;
  const logger = getLogger(ctx.c);

  // Skip CF transformation if format already matches, cos no conversion needed
  if (!variantPreset && !customCfOptions) {
    const { formatMatches } = await import('@/lib/variants');
    if (formatMatches(image.content_type, format)) {
      logger.debug('Skipping format conversion - format already matches', {
        format,
        originalContentType: image.content_type,
        imageId: image.id,
      });
      return null; // Caller will serve original
    }
  }

  const cfOptions =
    customCfOptions ||
    (variantPreset
      ? buildCfImageOptions(variantPreset, format)
      : {
          image: {
            format: mapToCloudflareFormat(format),
          },
        });

  // Ensure we're not trying to fetch from a variant path for format conversion
  // Format conversion should ALWAYS happen from the original file or a cached variant that EXISTS
  if (r2ImageUrl.includes('/__variants/') && !variantPreset) {
    logger.error(
      'Invalid format conversion attempt',
      new Error('Trying to convert from non-existent variant path'),
      {
        format,
        url: r2ImageUrl,
        imageId: ctx.image.id,
        filename: ctx.image.filename,
      }
    );
    return null;
  }

  try {
    const transformedResponse = await fetch(r2ImageUrl, {
      cf: cfOptions as RequestInitCfProperties,
      headers: extractSafeClientHeaders(ctx.c),
      signal: AbortSignal.timeout(30000),
    });

    if (transformedResponse.ok) {
      const body = await transformedResponse.arrayBuffer();
      const contentType =
        transformedResponse.headers.get('Content-Type') || getContentTypeForFormat(format);
      const etag = transformedResponse.headers.get('ETag') || '';

      logger.debug('Format conversion succeeded', {
        format,
        variant: variantPreset || 'none',
        url: r2ImageUrl,
        resultContentType: contentType,
        cfResized: transformedResponse.headers.get('cf-resized'),
      });

      return { body, contentType, etag };
    }

    // CF Image Resizing returned error status
    const errorBody = await transformedResponse.text().catch(() => 'Unable to read error body');
    logger.error(
      'Format conversion failed - CF returned error status',
      new Error(`CF Image Resizing HTTP ${transformedResponse.status}`),
      {
        format,
        variant: variantPreset || 'none',
        status: transformedResponse.status,
        statusText: transformedResponse.statusText,
        errorBody,
        url: r2ImageUrl,
        imageId: ctx.image.id,
        filename: ctx.image.filename,
      }
    );
  } catch (error) {
    logger.error('Format conversion fetch failed (timeout or network error)', error, {
      format,
      variant: variantPreset || 'none',
      url: r2ImageUrl,
      imageId: ctx.image.id,
      filename: ctx.image.filename,
    });
  }

  return null;
}

/**
 * Update last accessed timestamp (throttled to once per hour)
 */
function updateLastAccessed(ctx: ServingPipelineContext): void {
  const { c, db, image } = ctx;
  const logger = getLogger(c);

  c.executionCtx.waitUntil(
    (async () => {
      try {
        const kvCache = c.env.KV_CACHE;
        if (kvCache) {
          const throttleKey = `last_accessed:${image.id}`;
          const lastUpdate = await kvCache.get(throttleKey);

          if (lastUpdate) {
            return;
          }

          await db
            .update(images)
            .set({ last_accessed_at: now() })
            .where(eq(images.id, image.id))
            .run();

          await kvCache.put(throttleKey, now(), { expirationTtl: LAST_ACCESSED_THROTTLE_TTL_SEC });
        } else {
          await db
            .update(images)
            .set({ last_accessed_at: now() })
            .where(eq(images.id, image.id))
            .run();
        }
      } catch (error) {
        logger.error('Failed to update last_accessed_at', error, { imageId: image.id });
      }
    })()
  );
}

/**
 * Enqueue variant generation with KV fallback if queue fails
 */
async function enqueueVariantWithFallback(
  ctx: ServingPipelineContext,
  variant: VariantPreset
): Promise<void> {
  const { c, image } = ctx;
  const logger = getLogger(c);

  if (!c.env.VARIANT_QUEUE) {
    logger.warn('VARIANT_QUEUE not configured - variant generation skipped', {
      imageId: image.id,
      variant,
    });
    return;
  }

  try {
    await enqueueVariantGeneration(
      c.env.VARIANT_QUEUE,
      image.id,
      image.owner,
      image.album_slug,
      image.filename,
      variant
    );
  } catch (error) {
    logger.error('Failed to enqueue variant generation - using KV fallback', error, {
      imageId: image.id,
      variant,
    });

    if (c.env.KV_CACHE) {
      try {
        const fallbackKey = `variant:pending:${image.id}:${variant}`;
        const jobData = JSON.stringify({
          image_id: image.id,
          owner: image.owner,
          album_slug: image.album_slug,
          filename: image.filename,
          variant,
          queued_at: new Date().toISOString(),
        });

        await c.env.KV_CACHE.put(fallbackKey, jobData, { expirationTtl: 86400 });

        logger.info('Variant generation job stored in KV fallback', {
          imageId: image.id,
          variant,
        });
      } catch (kvError) {
        logger.error('KV fallback also failed - variant generation lost', kvError, {
          imageId: image.id,
          variant,
        });
      }
    }
  }
}

// ============================================================================
// ENCRYPTED IMAGE HANDLING
// ============================================================================

/**
 * Handle encrypted image serving if applicable
 * Returns Response if encrypted, null otherwise
 */
async function handleEncryptedImage(
  ctx: ServingPipelineContext,
  variant: VariantPreset
): Promise<Response | null> {
  const { c, image } = ctx;

  if (image.is_encrypted !== 1) {
    return null;
  }

  const url = new URL(c.req.url);
  const accessToken = url.searchParams.get('t');

  if (!accessToken) {
    return c.json(
      { code: 'UNAUTHORIZED', message: 'Access token required for encrypted image' },
      401
    );
  }

  // Use database fields to construct R2 key for consistency
  const r2Key =
    variant === 'original'
      ? getOriginalKey(image.owner, image.album_slug, image.filename)
      : getVariantKey(image.owner, image.album_slug, image.filename, variant);

  return await serveEncryptedImage(c, image, r2Key, variant, accessToken);
}

// ============================================================================
// ORIGINAL IMAGE SERVING
// ============================================================================

/**
 * Serve original image with optional format conversion
 */
async function serveOriginalImage(ctx: ServingPipelineContext): Promise<Response> {
  const { c, image, finalFormat, bucket, owner } = ctx;

  const originalKey = getOriginalKey(image.owner, image.album_slug, image.filename);
  const originalObject = await getObject(bucket, originalKey);

  if (!originalObject) {
    // Runtime healing: If database says uploaded=1 but R2 file is missing, mark for cleanup
    if (image.uploaded === 1) {
      return await healStorageInconsistency(ctx, originalKey);
    }

    return c.json({ code: 'NOT_FOUND', message: 'Original image not found' }, 404);
  }

  const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;

  // Apply format conversion if requested
  if (finalFormat) {
    if (!c.env.R2_CUSTOM_DOMAIN) {
      const logger = getLogger(c);
      logger.warn('Format conversion requested but R2_CUSTOM_DOMAIN not configured', {
        imageId: image.id,
        requestedFormat: finalFormat,
      });

      const bytesTransferred = Number(originalObject.size || 0);
      trackImageServe(c.executionCtx, c.env, {
        owner,
        imageId: image.id,
        variant: 'original',
        statusCode: 200,
        bytesTransferred,
        cfIpCountry: c.req.header('CF-IPCountry') || null,
        referrer: c.req.header('Referer') || null,
        requestedFormat: finalFormat,
      });

      return new Response(originalObject.body, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': CACHE_CONTROL_IMMUTABLE,
          ETag: originalObject.etag || '',
          'X-Variant-Status': 'original',
          'X-Format-Conversion-Skipped': 'R2_CUSTOM_DOMAIN not configured',
          ...getSvgSecurityHeaders(contentType),
          ...CORS_HEADERS_CDN,
        },
      });
    }

    const r2ImageUrl = `https://${c.env.R2_CUSTOM_DOMAIN}/${originalKey}`;
    const converted = await applyFormatConversion(ctx, r2ImageUrl, finalFormat, 'original');

    if (converted) {
      trackImageServe(c.executionCtx, c.env, {
        owner,
        imageId: image.id,
        variant: 'original',
        statusCode: 200,
        bytesTransferred: converted.body.byteLength,
        cfIpCountry: c.req.header('CF-IPCountry') || null,
        referrer: c.req.header('Referer') || null,
        requestedFormat: finalFormat,
      });

      return new Response(converted.body, {
        headers: {
          'Content-Type': converted.contentType,
          'Cache-Control': CACHE_CONTROL_IMMUTABLE,
          ETag: converted.etag,
          'X-Variant-Status': 'format-converted',
          ...CORS_HEADERS_CDN,
        },
      });
    }

    const logger = getLogger(c);
    logger.error(
      'Format conversion failed for original, serving original format',
      new Error('Format conversion returned null'),
      {
        owner,
        album: ctx.album,
        filename: ctx.filename,
        requestedFormat: finalFormat,
      }
    );
  }

  const bytesTransferred = Number(originalObject.size || 0);

  trackImageServe(c.executionCtx, c.env, {
    owner,
    imageId: image.id,
    variant: 'original',
    statusCode: 200,
    bytesTransferred,
    cfIpCountry: c.req.header('CF-IPCountry') || null,
    referrer: c.req.header('Referer') || null,
    requestedFormat: finalFormat || null,
  });

  return new Response(originalObject.body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': CACHE_CONTROL_IMMUTABLE,
      ETag: originalObject.etag || '',
      'X-Variant-Status': 'original',
      ...getSvgSecurityHeaders(contentType),
      ...CORS_HEADERS_CDN,
    },
  });
}

// ============================================================================
// VARIANT IMAGE SERVING
// ============================================================================

/**
 * Try to serve cached variant with format conversion if needed
 * Returns Response if successful, null if variant needs to be generated
 */
async function tryServeCachedVariant(
  ctx: ServingPipelineContext,
  variant: VariantPreset,
  variantKey: string,
  variantObject: any
): Promise<Response> {
  const { c, image, finalFormat, owner } = ctx;

  const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;

  // If format conversion is requested AND R2_CUSTOM_DOMAIN is available, apply format conversion to cached variant
  // Skip if the cached variant is already in the requested format
  const cachedContentType = variantObject.httpMetadata?.contentType;
  const { formatMatches } = await import('@/lib/variants');
  const needsFormatConversion =
    finalFormat && (!cachedContentType || !formatMatches(cachedContentType, finalFormat));

  if (needsFormatConversion && c.env.R2_CUSTOM_DOMAIN) {
    const variantR2Url = `https://${c.env.R2_CUSTOM_DOMAIN}/${variantKey}`;
    const converted = await applyFormatConversion(ctx, variantR2Url, finalFormat, variant);

    if (converted) {
      updateLastAccessed(ctx);

      trackImageServe(c.executionCtx, c.env, {
        owner,
        imageId: image.id,
        variant,
        statusCode: 200,
        bytesTransferred: converted.body.byteLength,
        cfIpCountry: c.req.header('CF-IPCountry') || null,
        referrer: c.req.header('Referer') || null,
        requestedFormat: finalFormat,
      });

      return new Response(converted.body, {
        headers: {
          'Content-Type': converted.contentType,
          'Cache-Control': CACHE_CONTROL_IMMUTABLE,
          ETag: variantObject.etag || '',
          'Content-Disposition': CONTENT_DISPOSITION_INLINE,
          [X_IMAGE_ID]: image.id,
          [X_VARIANT_STATUS]: 'cached-format-converted',
          ...CORS_HEADERS_CDN,
        },
      });
    }
    // Fall through to serve original format if conversion fails
  }

  // Serve cached variant in original format
  updateLastAccessed(ctx);

  const bytesTransferred = Number(variantObject.size || 0);
  trackImageServe(c.executionCtx, c.env, {
    owner,
    imageId: image.id,
    variant,
    statusCode: 200,
    bytesTransferred,
    cfIpCountry: c.req.header('CF-IPCountry') || null,
    referrer: c.req.header('Referer') || null,
    requestedFormat: finalFormat || null,
  });

  // Use Content-Type from R2 httpMetadata if available, otherwise fall back to original
  const variantContentType = variantObject.httpMetadata?.contentType || contentType;

  return new Response(variantObject.body as BodyInit, {
    headers: {
      'Content-Type': variantContentType,
      'Cache-Control': CACHE_CONTROL_IMMUTABLE,
      ETag: variantObject.etag || '',
      'Content-Disposition': CONTENT_DISPOSITION_INLINE,
      [X_IMAGE_ID]: image.id,
      ...CORS_HEADERS_CDN,
    },
  });
}

/**
 * Generate variant on-demand using Cloudflare Image Resizing
 */
async function generateVariantOnDemand(
  ctx: ServingPipelineContext,
  variant: VariantPreset,
  _variantKey: string,
  originalObject: any
): Promise<Response> {
  const { c, image, finalFormat, owner, bucket } = ctx;
  const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;

  const r2CustomDomain = c.env.R2_CUSTOM_DOMAIN;

  if (r2CustomDomain) {
    const originalKey = getOriginalKey(image.owner, image.album_slug, image.filename);
    const r2ImageUrl = `https://${r2CustomDomain}/${originalKey}`;
    const cfOptions = buildCfImageOptions(variant, finalFormat);

    const logger = getLogger(c);

    // Optimization: Skip CF transformation if it wouldn't change the image
    const { shouldSkipTransformation } = await import('@/lib/variants');
    if (
      shouldSkipTransformation(
        image.width,
        image.height,
        image.content_type,
        finalFormat,
        cfOptions.image
      )
    ) {
      logger.debug('Skipping CF transformation - no changes needed', {
        imageId: image.id,
        variant,
        originalWidth: image.width,
        originalHeight: image.height,
        originalContentType: image.content_type,
        requestedFormat: finalFormat || 'none',
      });

      // Serve original directly
      return await tryServeCachedVariant(ctx, 'original', originalKey, originalObject);
    }

    logger.debug('Generating variant on-demand', {
      imageId: image.id,
      variant,
      originalKey,
      r2ImageUrl,
      requestedFormat: finalFormat || 'none',
      cfOptions: JSON.stringify(cfOptions),
    });

    try {
      const transformedResponse = await fetch(r2ImageUrl, {
        cf: cfOptions as RequestInitCfProperties,
        headers: extractSafeClientHeaders(ctx.c),
        signal: AbortSignal.timeout(30000), // 30s timeout for CF Image Resizing
      });

      if (!transformedResponse.ok) {
        // CF Image Resizing returned error status - log and fallback to original
        const errorBody = await transformedResponse.text().catch(() => 'Unable to read error body');
        logger.error(
          'CF Image Resizing returned error status',
          new Error(`CF Image Resizing HTTP ${transformedResponse.status}`),
          {
            imageId: image.id,
            variant,
            status: transformedResponse.status,
            statusText: transformedResponse.statusText,
            errorBody,
            requestedFormat: finalFormat || 'none',
          }
        );
        // Fall through to serve original
      } else if (transformedResponse.ok) {
        const cfResized = transformedResponse.headers.get('cf-resized');
        const wasTransformed = cfResized !== null;

        if (wasTransformed) {
          const transformedBody = await transformedResponse.arrayBuffer();
          const logger = getLogger(c);

          const actualContentType = transformedResponse.headers.get('Content-Type') || contentType;

          logger.debug('CF Image Resizing response', {
            imageId: image.id,
            variant,
            requestedFormat: finalFormat || 'none',
            actualContentType,
            cfResized,
          });

          // Extract actual format from Content-Type to use in cache key
          // This prevents cache poisoning when CF returns different format than requested
          // Note: HEIF is the container format for AVIF, so treat image/heif as avif
          const actualFormat = actualContentType.includes('webp')
            ? 'webp'
            : actualContentType.includes('avif') || actualContentType.includes('heif')
              ? 'avif'
              : actualContentType.includes('png')
                ? 'png'
                : actualContentType.includes('jpeg')
                  ? 'jpeg'
                  : null;

          // Check if CF Image Resizing returned a different format than requested
          const formatMismatch = finalFormat && actualFormat !== finalFormat;
          if (formatMismatch) {
            logger.warn('CF Image Resizing returned different format than requested', {
              imageId: image.id,
              variant,
              requestedFormat: finalFormat,
              actualFormat,
              contentType: actualContentType,
            });
          }

          // Validate actualFormat before using in cache key
          if (!actualFormat) {
            logger.error('Unable to determine format from Content-Type for caching', {
              imageId: image.id,
              variant,
              contentType: actualContentType,
              requestedFormat: finalFormat,
            });

            trackImageServe(c.executionCtx, c.env, {
              owner,
              imageId: image.id,
              variant: `${variant}-format-detection-failed`,
              statusCode: 200,
              bytesTransferred: transformedBody.byteLength,
              cfIpCountry: c.req.header('CF-IPCountry') || null,
              referrer: c.req.header('Referer') || null,
              requestedFormat: finalFormat,
            });

            logger.warn('Format detection failure - variant not cached', {
              imageId: image.id,
              variant,
              contentType: actualContentType,
              requestedFormat: finalFormat,
              impact: 'no-cache',
            });

            return new Response(transformedBody, {
              headers: {
                'Content-Type': actualContentType,
                'Cache-Control': CACHE_CONTROL_VARIANT_PENDING,
                [X_VARIANT_STATUS]: 'transformed-uncached',
                ...CORS_HEADERS_CDN,
              },
            });
          }

          // Always cache with the actual delivered format to ensure cache correctness
          const cacheKey = getVariantKey(
            image.owner,
            image.album_slug,
            image.filename,
            variant,
            actualFormat,
            image.content_type
          );

          c.executionCtx.waitUntil(
            (async () => {
              try {
                await bucket.put(cacheKey, transformedBody, {
                  httpMetadata: {
                    contentType: actualContentType,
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
                  key: cacheKey,
                  requestedFormat: finalFormat || 'original',
                  actualFormat: actualContentType,
                });
              } catch (error) {
                logger.error('Failed to cache variant to R2', error, {
                  imageId: image.id,
                  variant,
                  key: cacheKey,
                });
              }
            })()
          );

          c.executionCtx.waitUntil(enqueueVariantWithFallback(ctx, variant));

          // Use actual Content-Type from CF Image Resizing
          const finalContentType =
            transformedResponse.headers.get('Content-Type') ||
            (finalFormat ? getContentTypeForFormat(finalFormat) : contentType);

          trackImageServe(c.executionCtx, c.env, {
            owner,
            imageId: image.id,
            variant,
            statusCode: 200,
            bytesTransferred: transformedBody.byteLength,
            cfIpCountry: c.req.header('CF-IPCountry') || null,
            referrer: c.req.header('Referer') || null,
            requestedFormat: finalFormat || null,
          });

          return new Response(transformedBody, {
            headers: {
              'Content-Type': finalContentType,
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
        const logger = getLogger(c);

        // CRITICAL FIX: If format conversion was requested but dimensions caused passthrough,
        // we still need to apply format conversion separately
        if (finalFormat && r2CustomDomain) {
          const { formatMatches } = await import('@/lib/variants');
          const originalContentType =
            transformedResponse.headers.get('Content-Type') || contentType;

          if (!formatMatches(originalContentType, finalFormat)) {
            logger.debug(
              'Passthrough detected but format mismatch - applying format-only conversion',
              {
                imageId: image.id,
                variant,
                originalContentType,
                requestedFormat: finalFormat,
              }
            );

            // Apply format-only conversion on the original
            const converted = await applyFormatConversion(ctx, r2ImageUrl, finalFormat);
            if (converted) {
              // Successfully converted format
              trackImageServe(c.executionCtx, c.env, {
                owner,
                imageId: image.id,
                variant: `${variant}-passthrough-converted`,
                statusCode: 200,
                bytesTransferred: converted.body.byteLength,
                cfIpCountry: c.req.header('CF-IPCountry') || null,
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
            // Fall through if conversion failed - serve original
          }
        }

        // No format conversion needed or conversion failed - serve passthrough original
        // CRITICAL: We MUST NOT cache this response with immutable headers,
        // as it would cache the full-size original at the variant URL forever.
        // Instead, use short-lived cache and enqueue for proper variant generation.
        const contentLength = transformedResponse.headers.get('Content-Length');
        const bytesTransferred = contentLength ? parseInt(contentLength, 10) : 0;

        c.executionCtx.waitUntil(enqueueVariantWithFallback(ctx, variant));

        logger.info('CF Image Resizing did not transform - serving original with pending cache', {
          imageId: image.id,
          variant,
          contentLength: bytesTransferred,
        });

        trackImageServe(c.executionCtx, c.env, {
          owner,
          imageId: image.id,
          variant: `${variant}-passthrough`,
          statusCode: 200,
          bytesTransferred,
          cfIpCountry: c.req.header('CF-IPCountry') || null,
          referrer: c.req.header('Referer') || null,
          requestedFormat: finalFormat || null,
        });

        return new Response(transformedResponse.body as BodyInit, {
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
      logger.error(
        'CF Image Resizing fetch failed (timeout or network error), falling back to original',
        error,
        {
          owner,
          album: ctx.album,
          filename: ctx.filename,
          variant,
        }
      );
    }
  }

  if (finalFormat && c.env.R2_CUSTOM_DOMAIN) {
    const originalKey = getOriginalKey(image.owner, image.album_slug, image.filename);
    const r2ImageUrl = `https://${c.env.R2_CUSTOM_DOMAIN}/${originalKey}`;
    const converted = await applyFormatConversion(ctx, r2ImageUrl, finalFormat);

    if (converted) {
      trackImageServe(c.executionCtx, c.env, {
        owner,
        imageId: image.id,
        variant,
        statusCode: 200,
        bytesTransferred: converted.body.byteLength,
        cfIpCountry: c.req.header('CF-IPCountry') || null,
        referrer: c.req.header('Referer') || null,
        requestedFormat: finalFormat,
      });

      return new Response(converted.body, {
        headers: {
          'Content-Type': converted.contentType,
          'Cache-Control': CACHE_CONTROL_VARIANT_PENDING,
          ETag: converted.etag,
          [X_VARIANT_STATUS]: 'format-only',
          ...CORS_HEADERS_CDN,
        },
      });
    }

    // Format conversion failed, log it
    const logger = getLogger(c);
    logger.warn('Format-only conversion failed, serving original', {
      imageId: image.id,
      variant,
      requestedFormat: finalFormat,
    });
  }

  // Last resort fallback: serve original format
  // Enqueue variant generation for async processing
  const variantStatus = c.env.VARIANT_QUEUE ? 'generating' : 'original';
  if (c.env.VARIANT_QUEUE) {
    c.executionCtx.waitUntil(enqueueVariantWithFallback(ctx, variant));
  }

  const bytesTransferred = Number(originalObject.size || 0);
  trackImageServe(c.executionCtx, c.env, {
    owner,
    imageId: image.id,
    variant: `${variant}-fallback`,
    statusCode: 200,
    bytesTransferred,
    cfIpCountry: c.req.header('CF-IPCountry') || null,
    referrer: c.req.header('Referer') || null,
    requestedFormat: finalFormat || null,
  });

  // Use short-lived cache when serving original as fallback,
  // to prevent caching the full-sized image while transformation is pending
  return new Response(originalObject.body as BodyInit, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': CACHE_CONTROL_VARIANT_PENDING,
      ETag: originalObject.etag || '',
      [X_VARIANT_STATUS]: variantStatus,
      ...getSvgSecurityHeaders(contentType),
      ...CORS_HEADERS_CDN,
    },
  });
}

/**
 * Serve variant image with optional format conversion
 */
async function serveVariantImage(
  ctx: ServingPipelineContext,
  variant: VariantPreset
): Promise<Response> {
  const { c, image, finalFormat, bucket, owner } = ctx;

  // Try to get variant with requested format first
  // Pass image content type for correct extension derivation when format is null
  const variantKey = getVariantKey(
    image.owner,
    image.album_slug,
    image.filename,
    variant,
    finalFormat,
    image.content_type
  );

  // Check if variant exists (with requested format if specified)
  const variantObject = await getObject(bucket, variantKey);

  // If variant exists, serve it
  if (variantObject) {
    return await tryServeCachedVariant(ctx, variant, variantKey, variantObject);
  }

  // Variant doesn't exist - need to generate it
  // Check rate limit first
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

  // Get original image for variant generation
  const originalKey = getOriginalKey(image.owner, image.album_slug, image.filename);
  const originalObject = await getObject(bucket, originalKey);

  if (!originalObject) {
    // Runtime healing: If database says uploaded=1 but R2 file is missing, mark for cleanup
    if (image.uploaded === 1) {
      return await healStorageInconsistency(ctx, originalKey, variant);
    }

    return c.json({ code: 'NOT_FOUND', message: 'Original image not found' }, 404);
  }

  const contentType = image.content_type || DEFAULT_IMAGE_MIME_TYPE;

  // Check if variant should be generated for this content type
  if (!shouldGenerateVariant(contentType, variant)) {
    const bytesTransferred = Number(originalObject.size || 0);
    trackImageServe(c.executionCtx, c.env, {
      owner,
      imageId: image.id,
      variant: `${variant}-no-generation`,
      statusCode: 200,
      bytesTransferred,
      cfIpCountry: c.req.header('CF-IPCountry') || null,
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

  // Generate variant on-demand
  return await generateVariantOnDemand(ctx, variant, variantKey, originalObject);
}

// ============================================================================
// MAIN ORCHESTRATOR
// ============================================================================

/**
 * Serve image with variant and format conversion support
 *
 * This is the main entry point that orchestrates the entire serving pipeline:
 * 1. Validate request and resolve format
 * 2. Handle incomplete uploads (auto-completion)
 * 3. Handle encrypted images if applicable
 * 4. Serve original or variant based on request
 */
export async function serveImage(
  c: CoreServingContext,
  owner: string,
  album: string,
  filename: string,
  variant: VariantPreset,
  requestedFormatFromUrl?: UrlSafeImageFormat | null
): Promise<Response> {
  // 1. Validate and setup
  const setupResult = await validateAndSetupImageRequest(
    c,
    owner,
    album,
    filename,
    requestedFormatFromUrl
  );
  if (setupResult instanceof Response) {
    return setupResult;
  }

  const ctx = setupResult;

  // 2. Handle incomplete uploads
  if (!ctx.image.uploaded) {
    const shouldContinue = await handleIncompleteUpload(ctx);
    if (!shouldContinue) {
      // Double-check upload status to prevent TOCTOU race condition
      // Another request may have completed the upload during our R2 check
      const freshImage = await ctx.db
        .select()
        .from(images)
        .where(eq(images.id, ctx.image.id))
        .limit(1);

      if (freshImage[0]?.uploaded === 1) {
        // Upload completed by another request - use fresh data and continue
        ctx.image = freshImage[0];
      } else {
        return c.json({ code: 'NOT_FOUND', message: 'Image not yet uploaded' }, 404);
      }
    } else {
      // Refresh image metadata after auto-complete to prevent using stale data
      // Retry a few times to wait for background operation to complete
      let retries = METADATA_REFRESH_RETRY_COUNT;
      while (retries > 0) {
        const freshImage = await ctx.db
          .select()
          .from(images)
          .where(eq(images.id, ctx.image.id))
          .limit(1);

        if (freshImage[0]?.uploaded === 1) {
          ctx.image = freshImage[0];
          break;
        }

        if (retries > 1) {
          await new Promise((resolve) => setTimeout(resolve, METADATA_REFRESH_RETRY_DELAY_MS));
        }
        retries--;
      }
    }
  }

  // 3. Handle encrypted images
  const encryptedResponse = await handleEncryptedImage(ctx, variant);
  if (encryptedResponse) {
    return encryptedResponse;
  }

  // 4. Serve original or variant
  if (variant === 'original') {
    return await serveOriginalImage(ctx);
  }

  return await serveVariantImage(ctx, variant);
}
