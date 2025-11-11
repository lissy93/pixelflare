/**
 * PixelFlare CDN - Main API Router
 *
 * Aggregates all feature routers and applies shared middleware
 * Routes: /v1/*
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { apiReference } from '@scalar/hono-api-reference';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from '@/middleware/auth';
import { authMiddleware } from '@/middleware/auth';
import { devAuthMiddleware } from '@/middleware/dev-auth';
import { imagesRouter } from './images';
import { albumsRouter } from './albums';
import { tagsRouter } from './tags';
import { keysRouter } from './keys';
import { favouritesRouter } from './favourites';
import { getDb } from '@/lib/db';
import { getImageById, markImageAsUploaded } from '@/services/images';
import { UnauthorizedError, NotFoundError, ValidationError } from '@/lib/errors';

export const apiRouter = new OpenAPIHono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>({
  defaultHook: (result, c) => {
    if (!result.success) {
      return c.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: result.error.flatten(),
        },
        400
      );
    }
    // Success case - continue with normal processing
    return;
  },
});

// Configure OpenAPI metadata
apiRouter.doc('/openapi.json', {
  openapi: '3.1.0',
  info: {
    title: 'PixelFlare CDN API',
    version: '1.0.0',
    description: 'Image hosting and CDN API with albums, tags, and variant generation',
  },
  servers: [
    {
      url: 'https://api.pixflare.com/v1',
      description: 'Production API',
    },
    {
      url: 'http://localhost:8787/v1',
      description: 'Local Development',
    },
  ],
});

// Serve interactive API documentation at /docs
apiRouter.get(
  '/docs',
  apiReference({
    theme: 'purple',
    // @ts-expect-error - Scalar types don't align perfectly with Hono
    spec: {
      url: '/v1/openapi.json',
    },
  })
);

/**
 * PUT /upload/:id - Upload file to R2 (with token authentication)
 * This endpoint uses token auth instead of the standard auth middleware
 */
apiRouter.put('/upload/:id', async (c) => {
  const imageId = c.req.param('id');

  const token = c.req.query('token');

  if (!token) {
    throw new UnauthorizedError('Missing upload token');
  }

  // Verify the upload token
  const { verifyUploadToken } = await import('@/lib/storage');
  if (!verifyUploadToken(token, imageId)) {
    throw new UnauthorizedError('Invalid or expired upload token');
  }

  // Get the image record to determine the R2 key
  const db = getDb(c.env.DB);
  const imageRecord = await getImageById(db, imageId);

  if (!imageRecord) {
    throw new NotFoundError('Image not found quite yet');
  }

  // Get the file from the request body
  const fileData = await c.req.arrayBuffer();

  if (!fileData || fileData.byteLength === 0) {
    throw new ValidationError('No file data provided');
  }

  // Build the R2 key
  const { buildR2Key } = await import('@pixflare/shared/urls');
  const r2Key = buildR2Key(imageRecord.owner, imageRecord.album_slug, imageRecord.filename);

  // Upload to R2
  const { putObject } = await import('@/lib/storage');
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
