/**
 * PixelFlare CDN - Images API Router
 *
 * Image management endpoints
 */

import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { images } from '../../../../database/schema';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from '@/middleware/auth';
import { requireScopes } from '@/middleware/auth';
import { getDb } from '@/lib/db';
import { listImages, createImage, getImage, updateImage, deleteImage, restoreImage, requestVariants, ensureUser, getImageById } from '@/services/images';
import { ensureDefaultAlbum } from '@/services/albums';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { checkUploadRateLimit } from '@/lib/rate-limit';
import { RATE_LIMIT_UPLOAD_BURST, RATE_LIMIT_UPLOAD_WINDOW_MS, VARIANT_PRESETS } from '@pixflare/config';
import { validateBody, schemas } from '@/lib/validation';
import { NotFoundError, ValidationError, RateLimitError } from '@/lib/errors';

export const imagesRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * GET /images - List images
 */
imagesRouter.get('/', requireScopes('read'), async (c) => {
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
});

/**
 * POST /images - Create image metadata and get upload URL
 */
imagesRouter.post('/', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  // Validate request body
  const body = await validateBody(c, schemas.createImage);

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
  await ensureUser(db, auth.owner, auth.email);

  // Ensure default album exists
  await ensureDefaultAlbum(db, auth.owner);

  // Create image
  const result = await createImage(db, auth.owner, body, c.env.CDN_PUBLIC_HOST, c.env.API_HOST);

  return c.json(result.image, 201);
});

/**
 * GET /images/:id - Get single image
 */
imagesRouter.get('/:id', requireScopes('read'), async (c) => {
  const auth = c.get('auth');
  const imageId = c.req.param('id');
  const db = getDb(c.env.DB);

  const image = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  return c.json(image);
});

/**
 * PATCH /images/:id - Update image metadata
 */
imagesRouter.patch('/:id', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const imageId = c.req.param('id');
  const db = getDb(c.env.DB);

  // Validate request body
  const body = await validateBody(c, schemas.updateImage);

  const image = await updateImage(db, auth.owner, imageId, body, c.env.CDN_PUBLIC_HOST);

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  return c.json(image);
});

/**
 * DELETE /images/:id - Soft delete image
 */
imagesRouter.delete('/:id', requireScopes('delete'), async (c) => {
  const auth = c.get('auth');
  const imageId = c.req.param('id');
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
imagesRouter.post('/:id/restore', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const imageId = c.req.param('id');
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
imagesRouter.post('/:id/variants', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const imageId = c.req.param('id');
  const db = getDb(c.env.DB);

  // Validate request body
  const body = await validateBody(c, schemas.generateVariants);

  // Validate variants against allowed presets
  const invalidVariants = body.variants.filter((v: any) => !VARIANT_PRESETS.includes(v));
  if (invalidVariants.length > 0) {
    throw new ValidationError('Invalid variants specified', { invalid: invalidVariants });
  }

  const image = await requestVariants(db, auth.owner, imageId, body.variants as any, c.env.CDN_PUBLIC_HOST);

  if (!image) {
    throw new NotFoundError('Image not found');
  }

  return c.json(image, 202);
});

/**
 * POST /images/:id/complete - Mark upload as complete (alternative to PUT endpoint)
 */
imagesRouter.post('/:id/complete', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const imageId = c.req.param('id');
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

  // Return updated image resource
  const updatedImage = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

  return c.json(updatedImage, 200);
});
