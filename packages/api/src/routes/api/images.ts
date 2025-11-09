/**
 * PixelFlare CDN - Images API Router
 *
 * Image management endpoints
 */

import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { images } from '../../../../database/schema';
import type { Env, CreateImageRequest, UpdateImageRequest, GenerateVariantsRequest } from '@pixflare/shared/types';
import type { AuthContext } from '../../middleware/auth';
import { requireScopes } from '../../middleware/auth';
import { getDb } from '../../lib/db';
import { badRequest, notFound, tooManyRequests, parseJsonBody, validateRequired, internalError } from '../../utils/responses';
import { listImages, createImage, getImage, updateImage, deleteImage, restoreImage, requestVariants, ensureUser, getImageById } from '../../services/images';
import { ensureDefaultAlbum } from '../../services/albums';
import { verifyTurnstileToken } from '../../lib/turnstile';
import { checkUploadRateLimit } from '../../lib/rate-limit';
import { RATE_LIMIT_UPLOAD_BURST, RATE_LIMIT_UPLOAD_WINDOW_MS, VARIANT_PRESETS } from '@pixflare/config';

export const imagesRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * GET /images - List images
 */
imagesRouter.get('/', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const limit = parseInt(c.req.query('limit') || '50');
    const cursor = c.req.query('cursor') || undefined;
    const album = c.req.query('album') || undefined;

    // Support multiple tags via repeated query params (tag=a&tag=b) or comma-separated (tag=a,b)
    const tagParam = c.req.query('tag');
    const tagParams = c.req.queries('tag'); // Array if multiple params
    let tag: string | string[] | undefined;
    if (tagParams && tagParams.length > 1) {
      tag = tagParams;
    } else if (tagParam && tagParam.includes(',')) {
      tag = tagParam.split(',').map(t => t.trim()).filter(Boolean);
    } else {
      tag = tagParam || undefined;
    }

    const search = c.req.query('search') || undefined;
    const sort = (c.req.query('sort') as 'relevance' | 'recent' | 'bytes' | undefined) || undefined;
    const includeDeleted = c.req.query('include_deleted') === 'true';
    const dateFrom = c.req.query('from') || undefined;
    const dateTo = c.req.query('to') || undefined;

    const result = await listImages(
      db,
      auth.owner,
      { limit, cursor, album, tag, search, sort, include_deleted: includeDeleted, dateFrom, dateTo },
      c.env.CDN_PUBLIC_HOST,
      c.env.DB
    );

    return c.json(result);
  } catch (error) {
    console.error('List images error:', error);
    return internalError(c);
  }
});

/**
 * POST /images - Create image metadata and get upload URL
 */
imagesRouter.post('/', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    // Parse request body
    const body = await parseJsonBody<CreateImageRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    // Validate required fields
    const validation = validateRequired(body, ['filename']);
    if (!validation.valid) {
      return badRequest(c, 'Missing required fields', { missing: validation.missing });
    }

    // Verify Turnstile if provided
    if (body.turnstile_token) {
      const turnstileResult = await verifyTurnstileToken(
        body.turnstile_token,
        c.env.TURNSTILE_SECRET_KEY,
        c.req.header('CF-Connecting-IP')
      );

      if (!turnstileResult.success) {
        return c.json({
          code: 'TURNSTILE_FAILED',
          message: 'Captcha verification failed',
          details: { errors: turnstileResult.errors },
        }, 400);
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
      return tooManyRequests(c, 'Upload rate limit exceeded');
    }

    // Ensure user exists
    await ensureUser(db, auth.owner, auth.email);

    // Ensure default album exists
    await ensureDefaultAlbum(db, auth.owner);

    // Create image
    const result = await createImage(db, auth.owner, body, c.env.CDN_PUBLIC_HOST, c.env.API_HOST);

    return c.json(result.image, 201);
  } catch (error) {
    console.error('Create image error:', error);
    return internalError(c);
  }
});

/**
 * GET /images/:id - Get single image
 */
imagesRouter.get('/:id', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    const image = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

    if (!image) {
      return notFound(c, 'Image not found');
    }

    return c.json(image);
  } catch (error) {
    console.error('Get image error:', error);
    return internalError(c);
  }
});

/**
 * PATCH /images/:id - Update image metadata
 */
imagesRouter.patch('/:id', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    const body = await parseJsonBody<UpdateImageRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    const image = await updateImage(db, auth.owner, imageId, body, c.env.CDN_PUBLIC_HOST);

    if (!image) {
      return notFound(c, 'Image not found');
    }

    return c.json(image);
  } catch (error) {
    console.error('Update image error:', error);
    return internalError(c);
  }
});

/**
 * DELETE /images/:id - Soft delete image
 */
imagesRouter.delete('/:id', requireScopes('delete'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    const image = await deleteImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

    if (!image) {
      return notFound(c, 'Image not found');
    }

    return c.json(image);
  } catch (error) {
    console.error('Delete image error:', error);
    return internalError(c);
  }
});

/**
 * POST /images/:id/restore - Restore a soft-deleted image
 */
imagesRouter.post('/:id/restore', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    const image = await restoreImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

    if (!image) {
      return notFound(c, 'Image not found');
    }

    return c.json(image);
  } catch (error) {
    console.error('Restore image error:', error);
    return internalError(c);
  }
});

/**
 * POST /images/:id/variants - Request variant generation
 */
imagesRouter.post('/:id/variants', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    const body = await parseJsonBody<GenerateVariantsRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    // Validate variants
    const invalidVariants = body.variants.filter((v: any) => !VARIANT_PRESETS.includes(v));
    if (invalidVariants.length > 0) {
      return badRequest(c, 'Invalid variants specified', { invalid: invalidVariants });
    }

    const image = await requestVariants(db, auth.owner, imageId, body.variants, c.env.CDN_PUBLIC_HOST);

    if (!image) {
      return notFound(c, 'Image not found');
    }

    return c.json(image, 202);
  } catch (error) {
    console.error('Request variants error:', error);
    return internalError(c);
  }
});

/**
 * POST /images/:id/complete - Mark upload as complete (alternative to PUT endpoint)
 */
imagesRouter.post('/:id/complete', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    // Get the image record
    const imageRecord = await getImageById(db, imageId);

    if (!imageRecord || imageRecord.owner !== auth.owner) {
      return notFound(c, 'Image not found');
    }

    // Verify file exists in R2
    const { buildR2Key } = await import('@pixflare/shared/urls');
    const r2Key = buildR2Key(imageRecord.owner, imageRecord.album_slug, imageRecord.filename);
    const { objectExists } = await import('../../lib/storage');

    const exists = await objectExists(c.env.R2_BUCKET, r2Key);
    if (!exists) {
      return badRequest(c, 'File not found in storage');
    }

    // Mark as uploaded
    await db
      .update(images)
      .set({ uploaded: 1, updated_at: new Date().toISOString() })
      .where(eq(images.id, imageId))
      .run();

    // Return updated image resource
    const updatedImage = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

    return c.json(updatedImage, 200);
  } catch (error) {
    console.error('Complete upload error:', error);
    return internalError(c);
  }
});
