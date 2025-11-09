/**
 * PixelFlare CDN - API Router
 *
 * Private API endpoints for authenticated users.
 * Routes: /v1/*
 */

import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { images } from '../../database/schema';
import type { Env, CreateImageRequest, UpdateImageRequest, GenerateVariantsRequest, CreateAlbumRequest, UpdateAlbumRequest, CreateTagRequest, UpdateTagRequest, CreateApiKeyRequest } from '@pixflare/shared/types';
import type { AuthContext } from './auth';
import { authMiddleware, requireScopes } from './auth';
import { devAuthMiddleware } from './dev-auth';
import { getDb } from './d1';
import { badRequest, notFound, conflict, tooManyRequests, parseJsonBody, validateRequired, internalError } from './responses';
import { listImages, createImage, getImage, updateImage, deleteImage, restoreImage, requestVariants, ensureUser } from './images';
import { listAlbums, createAlbum, getAlbum, updateAlbum, deleteAlbum, ensureDefaultAlbum } from './albums';
import { listTags, getTag, createTag, updateTag, deleteTag } from './tags';
import { listApiKeys, createApiKey, revokeApiKey } from './keys';
import { addFavourite, removeFavourite, listFavouritedImageIds } from './favourites';
import { verifyTurnstileToken } from './turnstile';
import { checkUploadRateLimit } from './rate';
import { RATE_LIMIT_UPLOAD_BURST, RATE_LIMIT_UPLOAD_WINDOW_MS, VARIANT_PRESETS } from '@pixflare/shared/constants';

export const apiRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

// Apply auth middleware to all API routes
// In development (no CF_ACCESS_AUD), use dev auth bypass
apiRouter.use('*', async (c, next) => {
  const isDev = !c.env.CF_ACCESS_AUD || c.env.CF_ACCESS_AUD === 'dev';

  if (isDev) {
    return devAuthMiddleware(c, next);
  }

  return authMiddleware(c, next);
});

// Health check (authenticated)
apiRouter.get('/health', (c) => {
  const auth = c.get('auth');

  return c.json({
    status: 'ok',
    time: new Date().toISOString(),
    owner_scope_valid: !!auth.owner,
  });
});

// ============================================================================
// IMAGES
// ============================================================================

/**
 * GET /v1/images - List images
 */
apiRouter.get('/images', requireScopes('read'), async (c) => {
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
 * POST /v1/images - Create image metadata and get upload URL
 */
apiRouter.post('/images', requireScopes('write'), async (c) => {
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
 * GET /v1/images/:id - Get single image
 */
apiRouter.get('/images/:id', requireScopes('read'), async (c) => {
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
 * PATCH /v1/images/:id - Update image metadata
 */
apiRouter.patch('/images/:id', requireScopes('write'), async (c) => {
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
 * DELETE /v1/images/:id - Soft delete image
 */
apiRouter.delete('/images/:id', requireScopes('delete'), async (c) => {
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
 * POST /v1/images/:id/restore - Restore a soft-deleted image
 */
apiRouter.post('/images/:id/restore', requireScopes('write'), async (c) => {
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
 * POST /v1/images/:id/variants - Request variant generation
 */
apiRouter.post('/images/:id/variants', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    const body = await parseJsonBody<GenerateVariantsRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    // Validate variants
    const invalidVariants = body.variants.filter((v) => !VARIANT_PRESETS.includes(v));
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
 * PUT /v1/upload/:id - Upload file to R2 (with token authentication)
 */
apiRouter.put('/upload/:id', async (c) => {
  try {
    const imageId = c.req.param('id');
    const token = c.req.query('token');

    if (!token) {
      return c.json({ error: 'Missing upload token' }, 401);
    }

    // Verify the upload token
    const { verifyUploadToken } = await import('./r2');
    if (!verifyUploadToken(token, imageId)) {
      return c.json({ error: 'Invalid or expired upload token' }, 401);
    }

    // Get the image record to determine the R2 key
    const db = getDb(c.env.DB);
    const { getImageById } = await import('./images');
    const imageRecord = await getImageById(db, imageId);

    if (!imageRecord) {
      return notFound(c, 'Image not found');
    }

    // Get the file from the request body
    const fileData = await c.req.arrayBuffer();

    if (!fileData || fileData.byteLength === 0) {
      return badRequest(c, 'No file data provided');
    }

    // Build the R2 key
    const { buildR2Key } = await import('@pixflare/shared/urls');
    const r2Key = buildR2Key(imageRecord.owner, imageRecord.album_slug, imageRecord.filename);

    // Upload to R2
    const { putObject } = await import('./r2');
    await putObject(c.env.R2_BUCKET, r2Key, fileData, {
      contentType: imageRecord.content_type || 'application/octet-stream',
      customMetadata: {
        imageId: imageRecord.id,
        owner: imageRecord.owner,
      },
    });

    // Mark image as uploaded in database
    await db
      .update(images)
      .set({ uploaded: 1, updated_at: new Date().toISOString() })
      .where(eq(images.id, imageId))
      .run();

    return c.json({ success: true, message: 'File uploaded successfully' }, 200);
  } catch (error) {
    console.error('Upload error:', error);
    return internalError(c);
  }
});

/**
 * POST /v1/images/:id/complete - Mark upload as complete (alternative to PUT endpoint)
 */
apiRouter.post('/images/:id/complete', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    // Get the image record
    const { getImageById } = await import('./images');
    const imageRecord = await getImageById(db, imageId);

    if (!imageRecord || imageRecord.owner !== auth.owner) {
      return notFound(c, 'Image not found');
    }

    // Verify file exists in R2
    const { buildR2Key } = await import('@pixflare/shared/urls');
    const r2Key = buildR2Key(imageRecord.owner, imageRecord.album_slug, imageRecord.filename);
    const { objectExists } = await import('./r2');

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
    const { getImage } = await import('./images');
    const updatedImage = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);

    return c.json(updatedImage, 200);
  } catch (error) {
    console.error('Complete upload error:', error);
    return internalError(c);
  }
});

// ============================================================================
// FAVOURITES
// ============================================================================

/**
 * POST /v1/images/:id/favourite - Add image to favourites
 */
apiRouter.post('/images/:id/favourite', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    // Verify image exists and belongs to user
    const image = await getImage(db, auth.owner, imageId, c.env.CDN_PUBLIC_HOST);
    if (!image) {
      return notFound(c, 'Image not found');
    }

    await addFavourite(db, auth.owner, imageId);

    return c.json({ message: 'Added to favourites' }, 200);
  } catch (error) {
    console.error('Add favourite error:', error);
    return internalError(c);
  }
});

/**
 * DELETE /v1/images/:id/favourite - Remove image from favourites
 */
apiRouter.delete('/images/:id/favourite', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const imageId = c.req.param('id');

    await removeFavourite(db, auth.owner, imageId);

    return c.json({ message: 'Removed from favourites' }, 200);
  } catch (error) {
    console.error('Remove favourite error:', error);
    return internalError(c);
  }
});

/**
 * GET /v1/favourites - List favourited images
 */
apiRouter.get('/favourites', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const imageIds = await listFavouritedImageIds(db, auth.owner);

    // Fetch full image resources for these IDs
    const images = await Promise.all(
      imageIds.map(id => getImage(db, auth.owner, id, c.env.CDN_PUBLIC_HOST))
    );

    // Filter out any null results (in case an image was deleted)
    const validImages = images.filter(img => img !== null);

    return c.json({ data: validImages });
  } catch (error) {
    console.error('List favourites error:', error);
    return internalError(c);
  }
});

// ============================================================================
// ALBUMS
// ============================================================================

/**
 * GET /v1/albums - List albums
 */
apiRouter.get('/albums', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const albums = await listAlbums(db, auth.owner);

    return c.json({ data: albums });
  } catch (error) {
    console.error('List albums error:', error);
    return internalError(c);
  }
});

/**
 * POST /v1/albums - Create album
 */
apiRouter.post('/albums', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const body = await parseJsonBody<CreateAlbumRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    const validation = validateRequired(body, ['album', 'title']);
    if (!validation.valid) {
      return badRequest(c, 'Missing required fields', { missing: validation.missing });
    }

    // Ensure user exists before creating album
    await ensureUser(db, auth.owner, auth.email);

    const album = await createAlbum(db, auth.owner, body);

    return c.json(album, 201);
  } catch (error) {
    if (error instanceof Error && error.message === 'Album already exists') {
      return conflict(c, 'Album already exists');
    }

    console.error('Create album error:', error);
    return internalError(c);
  }
});

/**
 * GET /v1/albums/:album - Get album details
 */
apiRouter.get('/albums/:album', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const albumSlug = c.req.param('album');

    const album = await getAlbum(db, auth.owner, albumSlug);

    if (!album) {
      return notFound(c, 'Album not found');
    }

    return c.json(album);
  } catch (error) {
    console.error('Get album error:', error);
    return internalError(c);
  }
});

/**
 * PATCH /v1/albums/:album - Update album
 */
apiRouter.patch('/albums/:album', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const albumSlug = c.req.param('album');

    const body = await parseJsonBody<UpdateAlbumRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    const album = await updateAlbum(db, auth.owner, albumSlug, body);

    if (!album) {
      return notFound(c, 'Album not found');
    }

    return c.json(album);
  } catch (error) {
    console.error('Update album error:', error);
    return internalError(c);
  }
});

/**
 * DELETE /v1/albums/:album - Delete album
 */
apiRouter.delete('/albums/:album', requireScopes('delete'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const albumSlug = c.req.param('album');

    const deleted = await deleteAlbum(db, auth.owner, albumSlug);

    if (!deleted) {
      return notFound(c, 'Album not found');
    }

    return c.body(null, 204);
  } catch (error) {
    if (error instanceof Error && error.message === 'Cannot delete default album') {
      return badRequest(c, 'Cannot delete default album');
    }

    console.error('Delete album error:', error);
    return internalError(c);
  }
});

// ============================================================================
// TAGS
// ============================================================================

/**
 * GET /v1/tags - List tags
 */
apiRouter.get('/tags', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const tags = await listTags(db, auth.owner);

    return c.json({ data: tags });
  } catch (error) {
    console.error('List tags error:', error);
    return internalError(c);
  }
});

/**
 * POST /v1/tags - Create a new tag
 */
apiRouter.post('/tags', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const data = await parseJsonBody<CreateTagRequest>(c);
    if (!data) return badRequest(c, 'Invalid JSON body');

    const validation = validateRequired(data, ['tag']);
    if (!validation.valid) return badRequest(c, validation.error);

    // Normalize tag slug
    const tagSlug = data.tag.toLowerCase().replace(/[._]/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
    if (!tagSlug) return badRequest(c, 'Tag name must contain at least one letter or number');

    const tag = await createTag(db, auth.owner, { ...data, tag: tagSlug });

    return c.json(tag, 201);
  } catch (error: any) {
    console.error('Create tag error:', error);
    if (error.message?.includes('UNIQUE')) {
      return conflict(c, 'Tag already exists');
    }
    return internalError(c);
  }
});

/**
 * GET /v1/tags/:tag - Get a specific tag
 */
apiRouter.get('/tags/:tag', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const tagSlug = c.req.param('tag');

    const tag = await getTag(db, auth.owner, tagSlug);
    if (!tag) return notFound(c, 'Tag not found');

    return c.json(tag);
  } catch (error) {
    console.error('Get tag error:', error);
    return internalError(c);
  }
});

/**
 * PATCH /v1/tags/:tag - Update a tag
 */
apiRouter.patch('/tags/:tag', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const tagSlug = c.req.param('tag');

    const data = await parseJsonBody<UpdateTagRequest>(c);
    if (!data) return badRequest(c, 'Invalid JSON body');

    const tag = await updateTag(db, auth.owner, tagSlug, data);
    if (!tag) return notFound(c, 'Tag not found');

    return c.json(tag);
  } catch (error) {
    console.error('Update tag error:', error);
    return internalError(c);
  }
});

/**
 * DELETE /v1/tags/:tag - Delete a tag
 */
apiRouter.delete('/tags/:tag', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const tagSlug = c.req.param('tag');

    await deleteTag(db, auth.owner, tagSlug);

    return c.json({ message: 'Tag deleted successfully' });
  } catch (error) {
    console.error('Delete tag error:', error);
    return internalError(c);
  }
});

// ============================================================================
// API KEYS
// ============================================================================

/**
 * GET /v1/keys - List API keys
 */
apiRouter.get('/keys', async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const keys = await listApiKeys(db, auth.owner);

    return c.json({ data: keys });
  } catch (error) {
    console.error('List keys error:', error);
    return internalError(c);
  }
});

/**
 * POST /v1/keys - Create API key
 */
apiRouter.post('/keys', async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const body = await parseJsonBody<CreateApiKeyRequest>(c);
    if (!body) {
      return badRequest(c, 'Invalid JSON body');
    }

    const validation = validateRequired(body, ['scopes']);
    if (!validation.valid) {
      return badRequest(c, 'Missing required fields', { missing: validation.missing });
    }

    const key = await createApiKey(db, auth.owner, body, c.env.API_HASH_SECRET);

    return c.json(key, 201);
  } catch (error) {
    console.error('Create key error:', error);
    return internalError(c);
  }
});

/**
 * DELETE /v1/keys/:keyId - Revoke API key
 */
apiRouter.delete('/keys/:keyId', async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const keyId = c.req.param('keyId');

    const revoked = await revokeApiKey(db, auth.owner, keyId);

    if (!revoked) {
      return notFound(c, 'API key not found');
    }

    return c.body(null, 204);
  } catch (error) {
    console.error('Revoke key error:', error);
    return internalError(c);
  }
});
