/**
 * Pixelflare CDN - Images API Router
 *
 * Image management endpoints with OpenAPI documentation
 */

import type { D1Database } from '@cloudflare/workers-types';
import { images } from '@database';
import { eq } from 'drizzle-orm';
import { VARIANT_PRESETS, type VariantPreset } from '@pixflare/config';
import { invalidateVariantCache } from '@/lib/cache';
import { getDb } from '@/lib/db';
import {
  NotFoundError,
  ValidationError,
  RateLimitError,
  QuotaExceededError,
  ServiceUnavailableError,
} from '@/lib/errors';
import { enqueueVariantGeneration } from '@/lib/queue';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import { getVariantKey } from '@/lib/storage';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { checkUsageLimits, invalidateUsageCache } from '@/lib/usage-limits';
import { getLogger } from '@/middleware/logging';
import {
  listImagesRoute,
  createImageRoute,
  getImageRoute,
  updateImageRoute,
  deleteImageRoute,
  restoreImageRoute,
  permanentDeleteImageRoute,
  listVariantsRoute,
  generateVariantsRoute,
  deleteVariantRoute,
  invalidateVariantCacheRoute,
  regenerateVariantRoute,
  completeUploadRoute,
  getImageAIRoute,
  analyzeImageRoute,
  generateImageTokenRoute,
  replaceImageRoute,
} from '@/schemas/images';
import { ensureDefaultAlbum } from '@/services/albums';
import {
  listImages,
  createImage,
  getImage,
  updateImage,
  deleteImage,
  restoreImage,
  requestVariants,
  getImageById,
  getImagesBatch,
  replaceImage,
} from '@/services/images';
import { hardDeleteImage } from '@/services/images/cleanup';
import { validateCustomLicenseOwnership } from '@/services/licenses';
import { ensureUserExists } from '@/services/users';

/**
 * Validate that a custom license key references a license owned by the user.
 * Throws ValidationError if the license is a custom license that doesn't belong to the user.
 */
async function ensureCustomLicenseOwnership(
  db: D1Database,
  owner: string,
  license: string | undefined
): Promise<void> {
  if (license && typeof license === 'string' && license.startsWith('custom:')) {
    const isValid = await validateCustomLicenseOwnership(db, owner, license);
    if (!isValid) {
      throw new ValidationError('Custom license not found or does not belong to you');
    }
  }
}

export const imagesRouter = createRouter();

// Apply scope requirements based on HTTP method
imagesRouter.use('*', requireScopesByMethod());

/**
 * GET /images - List images
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
imagesRouter.openapi(listImagesRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const query = c.req.valid('query');

  // Support multiple tags via repeated query params (tag=a&tag=b) or comma-separated (tag=a,b)
  const tagParam = query.tag;
  const tagParams = c.req.queries('tag'); // Array if multiple params
  let tag: string | string[] | undefined;
  if (tagParams && tagParams.length > 1) {
    tag = tagParams;
  } else if (tagParam && tagParam.includes(',')) {
    tag = tagParam
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  } else {
    tag = tagParam || undefined;
  }

  const result = await listImages(
    db,
    auth.owner,
    {
      limit: query.limit,
      cursor: query.cursor,
      offset: query.offset,
      album: query.album,
      tag,
      search: query.search,
      sort: query.sort,
      include_deleted: query.include_deleted,
      is_favourited: query.is_favourited,
      dateFrom: query.from,
      dateTo: query.to,
      include_metadata: query.include_metadata,
    },
    c.env.CDN_PUBLIC_HOST,
    c.env.DB
  );

  return c.json(result);
});

/**
 * POST /images - Create image metadata and get upload URL
 */
imagesRouter.openapi(createImageRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  // Verify Turnstile if provided
  if (body.turnstile_token) {
    const turnstileResult = await verifyTurnstileToken(
      body.turnstile_token,
      c.env.TURNSTILE_SECRET_KEY,
      c.req.header('CF-Connecting-IP')
    );

    if (!turnstileResult.success) {
      throw new ValidationError('Captcha verification failed', { errors: turnstileResult.errors });
    }
  }

  // Note: Global rate limiting is already applied in index.ts
  // No additional upload-specific rate limit needed - global limit covers all operations

  // Check usage limits (if enabled)
  const usageCheck = await checkUsageLimits(c.env, db, c.env.KV_CACHE, auth.owner);
  if (!usageCheck.allowed) {
    throw new QuotaExceededError('Upload limit reached', {
      limit: usageCheck.limit,
      current: usageCheck.current,
      percentage: usageCheck.percentage,
      plan: usageCheck.plan,
    });
  }

  // Validate custom license ownership if applicable
  await ensureCustomLicenseOwnership(c.env.DB, auth.owner, body.license);

  // Ensure user exists
  await ensureUserExists(db, auth.owner, auth.email || '', auth.owner);

  // Ensure default album exists
  await ensureDefaultAlbum(db, auth.owner);

  // Create image
  const result = await createImage(
    db,
    auth.owner,
    body,
    c.env.CDN_PUBLIC_HOST,
    c.env.API_HOST,
    c.env.UPLOAD_TOKEN_SECRET,
    c.env
  );

  // Invalidate usage cache after successful upload
  invalidateUsageCache(c.env.KV_CACHE, auth.owner).catch(() => {
    // Non-critical, ignore errors
  });

  return c.json(result.image, 201);
});

/**
 * GET /images/:id - Get single or multiple images
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
imagesRouter.openapi(getImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageIds } = c.req.valid('param');
  const db = getDb(c.env.DB);

  // Check if comma-separated IDs (batch request)
  if (imageIds.includes(',')) {
    const ids = imageIds
      .split(',')
      .map((id) => id.trim())
      .filter((id) => id.length > 0);
    const images = await getImagesBatch(db, auth.owner, ids, c.env.CDN_PUBLIC_HOST);
    return c.json(images);
  }

  // Single image request
  const image = await getImage(db, auth.owner, imageIds, c.env.CDN_PUBLIC_HOST);

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  return c.json(image);
});

/**
 * PATCH /images/:id - Update image metadata
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
imagesRouter.openapi(updateImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  // Validate custom license ownership if applicable
  await ensureCustomLicenseOwnership(c.env.DB, auth.owner, body.license);

  const image = await updateImage(db, auth.owner, imageId, body, c.env.CDN_PUBLIC_HOST, c.env);

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  return c.json(image);
});

/**
 * DELETE /images/:id - Soft delete image
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
imagesRouter.openapi(deleteImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const image = await deleteImage(
    db,
    auth.owner,
    imageId,
    c.env.CDN_PUBLIC_HOST,
    c.env,
    c.env.CLOUDFLARE_ZONE_ID,
    c.env.CLOUDFLARE_API_TOKEN
  );

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  // Invalidate usage cache after successful deletion
  invalidateUsageCache(c.env.KV_CACHE, auth.owner).catch(() => {
    // Non-critical, ignore errors
  });

  return c.json(image);
});

/**
 * POST /images/:id/restore - Restore a soft-deleted image
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
imagesRouter.openapi(restoreImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const image = await restoreImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST, c.env);

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  // Invalidate usage cache after successful restore
  invalidateUsageCache(c.env.KV_CACHE, auth.owner).catch(() => {
    // Non-critical, ignore errors
  });

  return c.json(image);
});

/**
 * DELETE /images/:id/permanent - Permanently delete image
 * Requires an image to have already been soft-deleted first
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
imagesRouter.openapi(permanentDeleteImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const success = await hardDeleteImage(
    db,
    c.env.R2_BUCKET,
    auth.owner,
    imageId,
    c.env,
    c.env.CDN_PUBLIC_HOST,
    c.env.CLOUDFLARE_ZONE_ID,
    c.env.CLOUDFLARE_API_TOKEN,
    true // requireSoftDeleted - CRITICAL SECURITY
  );

  if (!success) {
    throw new NotFoundError('Image not found or not deleted');
  }

  // Invalidate usage cache (though count shouldn't change for permanent delete of soft-deleted image)
  invalidateUsageCache(c.env.KV_CACHE, auth.owner).catch(() => {
    // Non-critical, ignore errors
  });

  return c.json({ success: true, message: 'Image permanently deleted' });
});

/**
 * GET /images/:id/variants - List existing variants
 */
imagesRouter.openapi(listVariantsRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const bucket = c.env.R2_BUCKET;

  const imageRecord = await getImageById(db, imageId);

  if (!imageRecord || imageRecord.owner !== auth.owner) {
    throw new NotFoundError('Image not found');
  }

  const { owner, album_slug: album, filename } = imageRecord;

  const preset: string[] = [];
  const custom: {
    key: string;
    params: Record<string, string | number>;
    size: number;
    uploaded: string;
  }[] = [];

  // List all variants from __variants directory
  const { stripExtension } = await import('@pixflare/shared/urls');
  const baseFilename = stripExtension(filename);
  const variantsPrefix = `${owner}/${album}/${baseFilename}/__variants/`;
  const variantsList = await bucket.list({ prefix: variantsPrefix });

  // Parse preset variants (e.g., "w256.webp" → "w256.webp")
  const presetSet = new Set<string>();
  for (const obj of variantsList.objects) {
    const key = obj.key;
    const variantWithFormat = key.substring(variantsPrefix.length); // e.g., "w256.webp"

    // Check if this is a preset variant by extracting the variant name
    const lastDotIndex = variantWithFormat.lastIndexOf('.');
    if (lastDotIndex !== -1) {
      const variantName = variantWithFormat.substring(0, lastDotIndex); // e.g., "w256"

      // Check if this is a preset variant (not custom)
      if (VARIANT_PRESETS.includes(variantName as any)) {
        // Include format in the variant string for display (e.g., "w256.webp")
        presetSet.add(variantWithFormat);
      }
    }
  }

  preset.push(...Array.from(presetSet).sort());

  // List custom variants
  const customPrefix = `${owner}/${album}/${filename}-custom-`;
  const listed = await bucket.list({ prefix: customPrefix });

  // Map short prefixes back to full parameter names
  const paramKeyMap: Record<string, string> = {
    seg: 'segment',
    sharp: 'sharpen',
  };

  for (const obj of listed.objects) {
    const key = obj.key;
    const variantKey = key.substring(customPrefix.length);

    const params: Record<string, string | number> = {};
    const parts = variantKey.split('-');

    for (const part of parts) {
      const match = part.match(/^([a-z]+)(.+)$/);
      if (match) {
        const [, shortKey, paramValue] = match;
        // Map short key to full parameter name (e.g., "seg" → "segment")
        // eslint-disable-next-line security/detect-object-injection -- shortKey is validated by regex to be [a-z]+ only
        const paramKey = paramKeyMap[shortKey] || shortKey;
        const numValue = parseFloat(paramValue);
        // eslint-disable-next-line security/detect-object-injection -- paramKey is validated by regex to be [a-z]+ only
        params[paramKey] = isNaN(numValue) ? paramValue : numValue;
      }
    }

    custom.push({
      key: variantKey,
      params,
      size: obj.size,
      uploaded: obj.uploaded.toISOString(),
    });
  }

  return c.json({ preset, custom }, 200);
});

/**
 * POST /images/:id/variants - Request variant generation
 */
imagesRouter.openapi(generateVariantsRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  // Validate variants against allowed presets
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const invalidVariants = body.variants.filter((v: any) => !VARIANT_PRESETS.includes(v));
  if (invalidVariants.length > 0) {
    throw new ValidationError('Invalid variants specified', { invalid: invalidVariants });
  }

  const image = await requestVariants(
    db,
    auth.owner,
    imageId,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body.variants as any,
    c.env.CDN_PUBLIC_HOST
  );

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  return c.json(image, 202);
});

/**
 * Helper function to build R2 key for variant (preset or custom)
 */
function buildVariantR2Key(
  owner: string,
  album: string,
  filename: string,
  variantKey: string,
  isPreset: boolean
): string {
  if (isPreset) {
    return getVariantKey(owner, album, filename, variantKey as VariantPreset);
  } else {
    return `${owner}/${album}/${filename}-custom-${variantKey}`;
  }
}

/**
 * DELETE /images/:id/variants/:variantKey - Delete variant
 */
imagesRouter.openapi(deleteVariantRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId, variantKey } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const bucket = c.env.R2_BUCKET;
  const logger = getLogger(c);

  // Get image to verify ownership
  const imageRecord = await getImageById(db, imageId);
  if (!imageRecord || imageRecord.deleted_at) {
    throw new NotFoundError('Image not found');
  }

  if (imageRecord.owner !== auth.owner) {
    throw new NotFoundError('Image not found');
  }

  const { owner, album_slug, filename } = imageRecord;

  // Determine if this is a preset variant or custom variant
  const isPresetVariant = VARIANT_PRESETS.includes(variantKey as VariantPreset);

  // Build the appropriate R2 key
  const r2Key = buildVariantR2Key(owner, album_slug, filename, variantKey, isPresetVariant);

  // Delete from R2
  try {
    await bucket.delete(r2Key);
    logger.info('Variant deleted from R2', { imageId, variantKey, r2Key });
  } catch (error) {
    logger.error('Failed to delete variant from R2', error, { imageId, variantKey, r2Key });
    throw new Error('Failed to delete variant from storage');
  }

  // Invalidate CDN cache
  await invalidateVariantCache(
    c.env.CLOUDFLARE_ZONE_ID,
    c.env.CLOUDFLARE_API_TOKEN,
    c.env.CDN_PUBLIC_HOST,
    owner,
    album_slug,
    filename,
    variantKey
  );

  // For custom variants, count remaining custom variants
  let customVariantCount: number | undefined;
  if (!isPresetVariant) {
    // Count using correct prefix pattern
    const customPrefix = `${owner}/${album_slug}/${filename}-custom-`;
    const listed = await bucket.list({ prefix: customPrefix });
    customVariantCount = listed.objects.length;
  }

  return c.json({ success: true, customVariantCount }, 200);
});

/**
 * POST /images/:id/variants/:variantKey/invalidate-cache - Invalidate variant cache
 */
imagesRouter.openapi(invalidateVariantCacheRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId, variantKey } = c.req.valid('param');
  const db = getDb(c.env.DB);

  // Get image to verify ownership
  const imageRecord = await getImageById(db, imageId);
  if (!imageRecord || imageRecord.deleted_at) {
    throw new NotFoundError('Image not found');
  }

  if (imageRecord.owner !== auth.owner) {
    throw new NotFoundError('Image not found');
  }

  const { owner, album_slug, filename } = imageRecord;

  // Invalidate CDN cache for this specific variant
  await invalidateVariantCache(
    c.env.CLOUDFLARE_ZONE_ID,
    c.env.CLOUDFLARE_API_TOKEN,
    c.env.CDN_PUBLIC_HOST,
    owner,
    album_slug,
    filename,
    variantKey
  );

  return c.json({ success: true }, 200);
});

/**
 * POST /images/:id/variants/:variantKey/regenerate - Regenerate variant
 */
imagesRouter.openapi(regenerateVariantRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId, variantKey } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const bucket = c.env.R2_BUCKET;
  const logger = getLogger(c);

  // Get image to verify ownership
  const imageRecord = await getImageById(db, imageId);
  if (!imageRecord || imageRecord.deleted_at) {
    throw new NotFoundError('Image not found');
  }

  if (imageRecord.owner !== auth.owner) {
    throw new NotFoundError('Image not found');
  }

  const { owner, album_slug, filename } = imageRecord;

  const isPresetVariant = VARIANT_PRESETS.includes(variantKey as VariantPreset);

  // Build the appropriate R2 key using helper function
  const r2Key = buildVariantR2Key(owner, album_slug, filename, variantKey, isPresetVariant);

  // Delete from R2
  try {
    await bucket.delete(r2Key);
    logger.info('Variant deleted from R2 for regeneration', { imageId, variantKey, r2Key });
  } catch (error) {
    logger.error('Failed to delete variant from R2', error, { imageId, variantKey, r2Key });
    throw new Error('Failed to delete variant from storage');
  }

  // Invalidate CDN cache
  await invalidateVariantCache(
    c.env.CLOUDFLARE_ZONE_ID,
    c.env.CLOUDFLARE_API_TOKEN,
    c.env.CDN_PUBLIC_HOST,
    owner,
    album_slug,
    filename,
    variantKey
  );

  // For preset variants, enqueue regeneration
  let status: 'queued' | 'manual' = 'manual';
  if (isPresetVariant && c.env.VARIANT_QUEUE) {
    // Safe to assert as VariantPreset since we've verified it's in VARIANT_PRESETS
    await enqueueVariantGeneration(
      c.env.VARIANT_QUEUE,
      imageRecord.id,
      owner,
      album_slug,
      filename,
      variantKey as VariantPreset
    );
    status = 'queued';
    logger.info('Preset variant regeneration queued', { imageId, variantKey });
  }

  return c.json({ success: true, status }, 200);
});

/**
 * POST /images/:id/complete - Mark upload as complete
 */
imagesRouter.openapi(completeUploadRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  // Get the image record
  const imageRecord = await getImageById(db, imageId);

  if (!imageRecord || imageRecord.owner !== auth.owner) {
    throw new NotFoundError('Image not found');
  }

  // Verify file exists in R2
  const { buildR2Key } = await import('@pixflare/shared/urls');
  const r2Key = buildR2Key(imageRecord.owner, imageRecord.album_slug, imageRecord.filename);
  const { objectExists } = await import('@/lib/storage');

  const exists = await objectExists(c.env.R2_BUCKET, r2Key);
  if (!exists) {
    throw new ValidationError('File not found in storage');
  }

  // Mark as uploaded
  await db
    .update(images)
    .set({ uploaded: 1, updated_at: new Date().toISOString() })
    .where(eq(images.id, imageId))
    .run();

  // Enqueue variant generation (which will also trigger AI classification)
  const { VARIANT_PRESETS } = await import('@pixflare/config');
  const { enqueueVariantGenerationBatch } = await import('@/lib/queue');

  if (c.env.VARIANT_QUEUE) {
    await enqueueVariantGenerationBatch(
      c.env.VARIANT_QUEUE,
      imageId,
      imageRecord.owner,
      imageRecord.album_slug,
      imageRecord.filename,
      [...VARIANT_PRESETS].filter((v) => v !== 'original')
    );
  }

  // Return updated image resource
  const updatedImage = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

  if (!updatedImage) {
    throw new NotFoundError('Image not found');
  }

  return c.json(updatedImage, 200);
});

/**
 * GET /images/:id/ai - Get AI analysis for an image
 */
imagesRouter.openapi(getImageAIRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  // Verify image exists and user has access
  const imageRecord = await getImageById(db, imageId);
  if (!imageRecord || imageRecord.owner !== auth.owner) {
    throw new NotFoundError('Image not found');
  }

  // Check if AI is enabled BEFORE checking for analysis
  const { isAIEnabled, getImageAnalysis, formatAIAnalysisResponse } =
    await import('@/services/ai-classification');
  if (!isAIEnabled(c.env)) {
    throw new ServiceUnavailableError('AI analysis is not enabled for this instance');
  }

  const analysis = await getImageAnalysis(db, auth.owner, imageId);
  if (!analysis) {
    throw new NotFoundError('AI analysis not found for this image');
  }

  return c.json(formatAIAnalysisResponse(imageId, analysis), 200);
});

/**
 * POST /images/:id/ai/analyze - Manually trigger AI analysis for an image
 */
imagesRouter.openapi(analyzeImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const { isAIEnabled } = await import('@/services/ai-classification');
  if (!isAIEnabled(c.env)) {
    throw new ServiceUnavailableError('AI analysis is not enabled for this instance');
  }

  const imageRecord = await getImageById(db, imageId);
  if (!imageRecord || imageRecord.owner !== auth.owner) {
    throw new NotFoundError('Image not found');
  }

  // Check if image format is supported for AI analysis (skip GIF, SVG, HEIC, HEIF)
  const { isFormatSupportedForAI, getAISupportedFormatsString } = await import('@pixflare/config');
  if (!isFormatSupportedForAI(imageRecord.content_type)) {
    throw new ValidationError(
      `Image format "${imageRecord.content_type}" is not supported for AI analysis. Supported formats: ${getAISupportedFormatsString()}.`
    );
  }

  const { checkReanalysisAllowed, analyzeAndStoreImage, formatAIAnalysisResponse } =
    await import('@/services/ai-classification');
  const reanalysisCheck = await checkReanalysisAllowed(db, auth.owner, imageId);

  if (!reanalysisCheck.allowed) {
    const { AI_PROCESSING } = await import('@pixflare/config');
    throw new RateLimitError(
      `Image was already analyzed recently. Next analysis allowed at ${reanalysisCheck.nextAllowedAt}. Cooldown period: ${AI_PROCESSING.REANALYSIS_COOLDOWN_DAYS} days.`
    );
  }

  const { getImageData } = await import('@/lib/storage');
  const imageData = await getImageData(
    c.env.R2_BUCKET,
    imageRecord.owner,
    imageRecord.album_slug,
    imageRecord.filename
  );

  if (!imageData) {
    throw new NotFoundError('Original image not found in storage');
  }
  const result = await analyzeAndStoreImage(c.env, db, imageId, auth.owner, imageData, {
    width: imageRecord.width || undefined,
    height: imageRecord.height || undefined,
  });

  return c.json(formatAIAnalysisResponse(imageId, result), 200);
});

/**
 * POST /images/:id/replace - Replace image file
 */
imagesRouter.openapi(replaceImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  // Note: Global rate limiting is already applied in index.ts
  // No additional upload-specific rate limit needed - global limit covers all operations

  // Check usage limits
  const usageCheck = await checkUsageLimits(c.env, db, c.env.KV_CACHE, auth.owner);
  if (!usageCheck.allowed) {
    throw new QuotaExceededError('Upload limit reached', {
      limit: usageCheck.limit,
      current: usageCheck.current,
      percentage: usageCheck.percentage,
      plan: usageCheck.plan,
    });
  }

  // Validate custom license ownership if applicable
  await ensureCustomLicenseOwnership(c.env.DB, auth.owner, body.license);

  // Replace image - variants will be deleted on actual upload
  const result = await replaceImage(
    db,
    auth.owner,
    imageId,
    body,
    c.env.CDN_PUBLIC_HOST,
    c.env.API_HOST,
    c.env.UPLOAD_TOKEN_SECRET,
    c.env
  );

  if (!result) {
    throw new NotFoundError('Image not found');
  }

  // Invalidate cache for this image (fire and forget)
  const { invalidateImageCache } = await import('@/lib/cache');
  invalidateImageCache(
    c.env.CLOUDFLARE_ZONE_ID,
    c.env.CLOUDFLARE_API_TOKEN,
    c.env.CDN_PUBLIC_HOST,
    result.image.owner,
    result.image.album,
    result.image.filename,
    result.image.status.variants_ready.join(','),
    result.image.id
  ).catch(() => {
    /* Cache invalidation is best-effort */
  });

  return c.json(result.image, 200);
});

/**
 * POST /images/:id/token - Generate access token for encrypted image
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
imagesRouter.openapi(generateImageTokenRoute, async (c) => {
  const { id: imageId } = c.req.valid('param');
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const body = (c.req.valid('json') || {}) as { variant?: string; expires_in?: number };

  const imageRecord = await db.select().from(images).where(eq(images.id, imageId)).get();

  if (!imageRecord) {
    throw new NotFoundError('Image not found');
  }

  if (imageRecord.owner !== auth.owner) {
    throw new NotFoundError('Image not found');
  }

  if (imageRecord.deleted_at) {
    throw new NotFoundError('Image has been deleted');
  }

  if (imageRecord.is_encrypted !== 1) {
    return c.json({ code: 'VALIDATION_ERROR', message: 'Image is not encrypted' }, 400);
  }

  if (!imageRecord.key_version) {
    return c.json({ code: 'INTERNAL_ERROR', message: 'Invalid encryption metadata' }, 500);
  }

  const variant = body.variant || 'original';
  const expiresIn = body.expires_in || 3600;
  const expiresAt = Math.floor(Date.now() / 1000) + expiresIn;

  const { generateAccessToken } = await import('@/lib/encryption');
  const token = await generateAccessToken(
    imageId,
    variant === 'original' ? null : variant,
    expiresAt,
    imageRecord.key_version,
    c.env.UPLOAD_TOKEN_SECRET
  );

  const protocol =
    c.env.CDN_PUBLIC_HOST.includes('localhost') || c.env.CDN_PUBLIC_HOST.startsWith('127.0.0.1')
      ? 'http://'
      : 'https://';
  const url =
    variant === 'original'
      ? `${protocol}${c.env.CDN_PUBLIC_HOST}/i/${imageId}?t=${token}`
      : `${protocol}${c.env.CDN_PUBLIC_HOST}/i/${imageId}/${variant}?t=${token}`;

  return c.json({
    token,
    url,
    expires_at: new Date(expiresAt * 1000).toISOString(),
    variant,
  });
});
