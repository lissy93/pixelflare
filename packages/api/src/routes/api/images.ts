/**
 * PixelFlare CDN - Images API Router
 *
 * Image management endpoints with OpenAPI documentation
 */

import { images } from '@database';
import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { eq } from 'drizzle-orm';
import {
  RATE_LIMIT_UPLOAD_BURST,
  RATE_LIMIT_UPLOAD_WINDOW_MS,
  VARIANT_PRESETS,
  PAGINATION,
} from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { NotFoundError, ValidationError, RateLimitError, ServiceUnavailableError } from '@/lib/errors';
import { ImageResourceSchema, PaginatedImagesSchema, AIAnalysisResourceSchema, ErrorResponseSchema } from '@/lib/openapi-schemas';
import { checkUploadRateLimit } from '@/lib/rate-limit';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { schemas } from '@/lib/validation';
import { validationHook } from '@/lib/validation-hook';
import type { AuthContext } from '@/middleware/auth';
import { requireScopes } from '@/middleware/auth';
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
} from '@/services/images';
import { ensureUserExists } from '@/services/users';

export const imagesRouter = new OpenAPIHono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>({
  defaultHook: validationHook,
});

// Apply read scope requirement to GET routes
imagesRouter.use('/', requireScopes('read'));
imagesRouter.use('/:id', requireScopes('read'));

// Apply write/delete scope requirements to mutating routes
imagesRouter.use(async (c, next) => {
  const method = c.req.method;
  const path = c.req.path;

  if (
    method === 'POST' &&
    (path.includes('/restore') ||
      path.includes('/variants') ||
      path.includes('/complete') ||
      path.endsWith('/images'))
  ) {
    return requireScopes('write')(c, next);
  }
  if (method === 'PATCH') {
    return requireScopes('write')(c, next);
  }
  if (method === 'DELETE') {
    return requireScopes('delete')(c, next);
  }
  await next();
});

/**
 * GET /images - List images
 */
const listImagesRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Images'],
  summary: 'List images',
  description:
    'Returns a paginated list of images with optional filtering by album, tags, search terms, date range, and more. Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  request: {
    query: z.object({
      limit: z.coerce.number().int().min(1).max(PAGINATION.MAX_LIMIT).optional().default(PAGINATION.DEFAULT_LIMIT).openapi({
        example: PAGINATION.DEFAULT_LIMIT,
        description: `Number of images to return (max ${PAGINATION.MAX_LIMIT})`,
      }),
      cursor: z.string().optional().openapi({
        example: 'img_xyz789',
        description: 'Pagination cursor from previous response',
      }),
      album: z.string().optional().openapi({
        example: 'vacation-2024',
        description: 'Filter by album slug',
      }),
      tag: z.string().optional().openapi({
        example: 'nature,sunset',
        description: 'Filter by tag(s) - comma-separated for multiple tags',
      }),
      search: z.string().optional().openapi({
        example: 'sunset beach',
        description: 'Search in filename, title, description, and tags',
      }),
      sort: z.enum(['relevance', 'recent', 'bytes']).optional().openapi({
        example: 'recent',
        description: 'Sort order - relevance (for search), recent, or bytes',
      }),
      include_deleted: z.coerce.boolean().optional().openapi({
        example: false,
        description: 'Include soft-deleted images',
      }),
      from: z.string().optional().openapi({
        example: '2024-01-01',
        description: 'Filter images created on or after this date (YYYY-MM-DD)',
      }),
      to: z.string().optional().openapi({
        example: '2024-12-31',
        description: 'Filter images created on or before this date (YYYY-MM-DD)',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Images retrieved successfully',
      content: {
        'application/json': {
          schema: PaginatedImagesSchema,
        },
      },
    },
  },
});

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
      album: query.album,
      tag,
      search: query.search,
      sort: query.sort,
      include_deleted: query.include_deleted,
      dateFrom: query.from,
      dateTo: query.to,
    },
    c.env.CDN_PUBLIC_HOST,
    c.env.DB
  );

  return c.json(result);
});

/**
 * POST /images - Create image metadata and get upload URL
 */
const createImageRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Images'],
  summary: 'Create image metadata',
  description:
    'Creates image metadata and returns an upload URL. The image file must be uploaded to the provided URL within 1 hour. Returns 400 for validation errors, 401 if unauthorized, 409 if file already exists, or 429 if rate limit exceeded.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: schemas.createImage,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Image created successfully with upload URL',
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
    },
  },
});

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

  // Check rate limit
  const rateLimit = await checkUploadRateLimit(
    c.env.KV_CACHE,
    auth.owner,
    RATE_LIMIT_UPLOAD_BURST,
    RATE_LIMIT_UPLOAD_WINDOW_MS
  );

  if (!rateLimit.allowed) {
    throw new RateLimitError('Upload rate limit exceeded');
  }

  // Ensure user exists
  await ensureUserExists(auth.owner, auth.email || '', auth.owner, db);

  // Ensure default album exists
  await ensureDefaultAlbum(db, auth.owner);

  // Create image
  const result = await createImage(
    db,
    auth.owner,
    body,
    c.env.CDN_PUBLIC_HOST,
    c.env.API_HOST,
    c.env.UPLOAD_TOKEN_SECRET
  );

  return c.json(result.image, 201);
});

/**
 * GET /images/:id - Get single or multiple images
 */
const getImageRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Images'],
  summary: 'Get image details',
  description:
    'Returns detailed information about one or more images. Supports comma-separated IDs for batch requests (e.g., /images/:id1,:id2,:id3). Returns single object for one ID, array for multiple IDs. Returns 401 if unauthorized or 404 if image not found (single ID only).',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        param: {
          name: 'id',
          in: 'path',
        },
        example: 'img_abc123',
        description: 'Image ID or comma-separated IDs (e.g., id1,id2,id3)',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Image details retrieved successfully',
      content: {
        'application/json': {
          schema: z.union([ImageResourceSchema, z.array(ImageResourceSchema)]),
        },
      },
    },
  },
});

imagesRouter.openapi(getImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageIds } = c.req.valid('param');
  const db = getDb(c.env.DB);

  // Check if comma-separated IDs (batch request)
  if (imageIds.includes(',')) {
    const ids = imageIds.split(',').map((id) => id.trim()).filter((id) => id.length > 0);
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
const updateImageRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Images'],
  summary: 'Update image metadata',
  description:
    'Updates image metadata such as title, description, album, tags, license, or visibility. Returns 400 for validation errors, 401 if unauthorized, or 404 if image not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        param: {
          name: 'id',
          in: 'path',
        },
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
    body: {
      content: {
        'application/json': {
          schema: schemas.updateImage,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Image updated successfully',
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
    },
  },
});

imagesRouter.openapi(updateImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const body = c.req.valid('json');

  const image = await updateImage(db, auth.owner, imageId, body, c.env.CDN_PUBLIC_HOST);

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  return c.json(image);
});

/**
 * DELETE /images/:id - Soft delete image
 */
const deleteImageRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Images'],
  summary: 'Delete an image',
  description:
    'Soft deletes an image. The image is marked as deleted but not immediately removed from storage, allowing it to be restored. Returns 401 if unauthorized or 404 if image not found.',
  security: [{ Bearer: ['delete'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        param: {
          name: 'id',
          in: 'path',
        },
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Image deleted successfully',
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
    },
  },
});

imagesRouter.openapi(deleteImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const image = await deleteImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  return c.json(image);
});

/**
 * POST /images/:id/restore - Restore a soft-deleted image
 */
const restoreImageRoute = createRoute({
  method: 'post',
  path: '/{id}/restore',
  tags: ['Images'],
  summary: 'Restore a deleted image',
  description:
    'Restores a previously soft-deleted image. Returns 401 if unauthorized or 404 if image not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        param: {
          name: 'id',
          in: 'path',
        },
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Image restored successfully',
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
    },
  },
});

imagesRouter.openapi(restoreImageRoute, async (c) => {
  const auth = c.get('auth');
  const { id: imageId } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const image = await restoreImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  return c.json(image);
});

/**
 * POST /images/:id/variants - Request variant generation
 */
const generateVariantsRoute = createRoute({
  method: 'post',
  path: '/{id}/variants',
  tags: ['Images'],
  summary: 'Request variant generation',
  description:
    'Requests generation of image variants (thumbnails, different sizes). The variants will be generated asynchronously. Returns 400 for invalid variants, 401 if unauthorized, or 404 if image not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        param: {
          name: 'id',
          in: 'path',
        },
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
    body: {
      content: {
        'application/json': {
          schema: schemas.generateVariants,
        },
      },
      required: true,
    },
  },
  responses: {
    202: {
      description: 'Variant generation request accepted',
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
    },
  },
});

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
 * POST /images/:id/complete - Mark upload as complete
 */
const completeUploadRoute = createRoute({
  method: 'post',
  path: '/{id}/complete',
  tags: ['Images'],
  summary: 'Mark upload as complete',
  description:
    'Marks an image upload as complete after the file has been uploaded to the provided upload URL. Returns 400 if file not found in storage, 401 if unauthorized, or 404 if image not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        param: {
          name: 'id',
          in: 'path',
        },
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Upload marked as complete',
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
    },
  },
});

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

  if (c.env.IMAGE_PROCESSING_QUEUE) {
    await enqueueVariantGenerationBatch(
      c.env.IMAGE_PROCESSING_QUEUE,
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

// ====================================================================================
// GET /v1/images/:id/ai - Get AI analysis for an image
// ====================================================================================

const getImageAIRoute = createRoute({
  method: 'get',
  path: '/:id/ai',
  tags: ['images'],
  summary: 'Get AI analysis for an image',
  description: 'Retrieve AI-generated classification, caption, and metadata for a specific image',
  request: {
    params: z.object({
      id: z.string().openapi({
        description: 'Image ID',
        example: 'abc123def456',
      }),
    }),
  },
  responses: {
    200: {
      description: 'AI analysis retrieved successfully',
      content: {
        'application/json': {
          schema: AIAnalysisResourceSchema,
        },
      },
    },
    404: {
      description: 'Image or AI analysis not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    503: {
      description: 'AI analysis is not enabled for this instance',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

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
  const { isAIEnabled, getImageAnalysis, formatAIAnalysisResponse } = await import('@/services/ai-classification');
  if (!isAIEnabled(c.env)) {
    throw new ServiceUnavailableError('AI analysis is not enabled for this instance');
  }

  const analysis = await getImageAnalysis(db, auth.owner, imageId);
  if (!analysis) {
    throw new NotFoundError('AI analysis not found for this image');
  }

  return c.json(formatAIAnalysisResponse(imageId, analysis), 200);
});

// ====================================================================================
// POST /v1/images/:id/ai/analyze - Manually trigger AI analysis for an image
// ====================================================================================

const analyzeImageRoute = createRoute({
  method: 'post',
  path: '/:id/ai/analyze',
  tags: ['images'],
  summary: 'Trigger AI analysis for an image',
  description: 'Manually trigger AI classification, caption generation, and analysis for an image. Useful for testing or reprocessing.',
  request: {
    params: z.object({
      id: z.string().openapi({ example: 'abc123def456' }),
    }),
  },
  responses: {
    200: {
      description: 'AI analysis completed successfully',
      content: {
        'application/json': {
          schema: AIAnalysisResourceSchema,
        },
      },
    },
    404: {
      description: 'Image not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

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

  const { checkReanalysisAllowed, analyzeAndStoreImage, formatAIAnalysisResponse } = await import('@/services/ai-classification');
  const reanalysisCheck = await checkReanalysisAllowed(db, auth.owner, imageId);

  if (!reanalysisCheck.allowed) {
    const { AI_PROCESSING } = await import('@pixflare/config');
    throw new RateLimitError(
      `Image was already analyzed recently. Next analysis allowed at ${reanalysisCheck.nextAllowedAt}. Cooldown period: ${AI_PROCESSING.REANALYSIS_COOLDOWN_DAYS} days.`
    );
  }

  const { getImageData } = await import('@/lib/storage');
  const imageData = await getImageData(c.env.R2_BUCKET, imageRecord.owner, imageRecord.album_slug, imageRecord.filename);

  if (!imageData) {
    throw new NotFoundError('Original image not found in storage');
  }
  const result = await analyzeAndStoreImage(c.env, db, imageId, auth.owner, imageData, {
    width: imageRecord.width || undefined,
    height: imageRecord.height || undefined,
  });

  return c.json(formatAIAnalysisResponse(imageId, result), 200);
});
