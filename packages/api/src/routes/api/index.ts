/**
 * PixelFlare CDN - Main API Router
 *
 * Aggregates all feature routers and applies shared middleware
 * Routes: /v1/*
 */

import { Hono } from 'hono';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from '../../middleware/auth';
import { authMiddleware } from '../../middleware/auth';
import { devAuthMiddleware } from '../../middleware/dev-auth';
import { imagesRouter } from './images';
import { albumsRouter } from './albums';
import { tagsRouter } from './tags';
import { keysRouter } from './keys';
import { favouritesRouter } from './favourites';
import { getDb } from '../../lib/db';
import { getImageById, markImageAsUploaded } from '../../services/images';
import { badRequest, notFound, internalError } from '../../utils/responses';

export const apiRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * PUT /upload/:id - Upload file to R2 (with token authentication)
 * This endpoint uses token auth instead of the standard auth middleware
 */
apiRouter.put('/upload/:id', async (c) => {
  try {
    const imageId = c.req.param('id');
    const token = c.req.query('token');

    if (!token) {
      return c.json({ error: 'Missing upload token' }, 401);
    }

    // Verify the upload token
    const { verifyUploadToken } = await import('../../lib/storage');
    if (!verifyUploadToken(token, imageId)) {
      return c.json({ error: 'Invalid or expired upload token' }, 401);
    }

    // Get the image record to determine the R2 key
    const db = getDb(c.env.DB);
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
    const { putObject } = await import('../../lib/storage');
    await putObject(c.env.R2_BUCKET, r2Key, fileData, {
      contentType: imageRecord.content_type || 'application/octet-stream',
      customMetadata: {
        imageId: imageRecord.id,
        owner: imageRecord.owner,
      },
    });

    // Mark image as uploaded in database
    await markImageAsUploaded(db, imageId);

    return c.json({ success: true, message: 'File uploaded successfully' }, 200);
  } catch (error) {
    console.error('Upload error:', error);
    return internalError(c);
  }
});

// Apply auth middleware to all API routes (except upload which has its own token auth)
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

// Mount feature routers
apiRouter.route('/images', imagesRouter);
apiRouter.route('/albums', albumsRouter);
apiRouter.route('/tags', tagsRouter);
apiRouter.route('/keys', keysRouter);

// Favourites routes (includes /images/:id/favourite and /favourites)
apiRouter.route('/', favouritesRouter);
