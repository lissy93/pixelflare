/**
 * PixelFlare CDN - API Router
 *
 * Private API endpoints for authenticated users.
 * Routes: /v1/*
 */

import { Hono } from 'hono';
import type { Env, CreateImageRequest, UpdateImageRequest, GenerateVariantsRequest, CreateAlbumRequest, UpdateAlbumRequest, CreateTagRequest, UpdateTagRequest, CreateApiKeyRequest } from '@pixflare/shared/types';
import type { AuthContext } from './auth';
import { authMiddleware, requireScopes } from './auth';
import { devAuthMiddleware } from './dev-auth';
import { getDb } from './d1';
import { badRequest, notFound, conflict, tooManyRequests, parseJsonBody, validateRequired, internalError } from './responses';
import { listImages, createImage, getImage, updateImage, deleteImage, requestVariants, ensureUser } from './images';
import { listAlbums, createAlbum, getAlbum, updateAlbum, deleteAlbum, ensureDefaultAlbum } from './albums';
import { listTags, getTag, createTag, updateTag, deleteTag } from './tags';
import { listApiKeys, createApiKey, revokeApiKey } from './keys';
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
    const tag = c.req.query('tag') || undefined;
    const includeDeleted = c.req.query('include_deleted') === 'true';

    const result = await listImages(
      db,
      auth.owner,
      { limit, cursor, album, tag, include_deleted: includeDeleted },
      c.env.CDN_PUBLIC_HOST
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
    const result = await createImage(db, auth.owner, body, c.env.CDN_PUBLIC_HOST);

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
