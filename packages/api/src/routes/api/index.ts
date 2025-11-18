/**
 * PixelFlare CDN - Main API Router
 *
 * Aggregates all feature routers and applies shared middleware
 * Routes: /v1/*
 */

import { OpenAPIHono } from '@hono/zod-openapi';
import { apiReference } from '@scalar/hono-api-reference';
import type { Env, CloudflareAccessIdentity } from '@pixflare/shared/types';
import { albumsRouter } from './albums';
import { favouritesRouter } from './favourites';
import { imagesRouter } from './images';
import { keysRouter } from './keys';
import { tagsRouter } from './tags';
import { getDb } from '@/lib/db';
import { UnauthorizedError, NotFoundError, ValidationError } from '@/lib/errors';
import { validationHook } from '@/lib/validation-hook';
import type { AuthContext } from '@/middleware/auth';
import { authMiddleware } from '@/middleware/auth';
import { getImageById, markImageAsUploaded } from '@/services/images';
import { getLogger } from '@/middleware/logging';

export const apiRouter = new OpenAPIHono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>({
  defaultHook: validationHook,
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
      url: 'https://api.pixelflare.cc/v1',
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
// Auth middleware handles all modes: no-auth, mock auth, and real auth
apiRouter.use('*', authMiddleware);

// Health check (authenticated)
apiRouter.get('/health', (c) => {
  const auth = c.get('auth');

  return c.json({
    status: 'ok',
    time: new Date().toISOString(),
    owner_scope_valid: !!auth.owner,
  });
});

// User info endpoint - returns current authenticated user info (legacy)
// Note: Use /me instead for full identity information
apiRouter.get('/user', (c) => {
  const auth = c.get('auth');
  const isDev = !c.env.CF_ACCESS_AUD || c.env.CF_ACCESS_AUD === 'dev';

  return c.json({
    owner: auth.owner,
    email: auth.email,
    isApiKey: auth.isApiKey,
    scopes: auth.scopes,
    authMode: isDev ? 'no-auth' : c.env.MOCK_AUTH_ENABLED === 'true' ? 'mock' : 'cloudflare-access',
  });
});

// /me endpoint - enriched user identity from Cloudflare Access
apiRouter.get('/me', async (c) => {
  const auth = c.get('auth');
  const isDev = !c.env.CF_ACCESS_AUD || c.env.CF_ACCESS_AUD === 'dev';
  const isMock = c.env.MOCK_AUTH_ENABLED === 'true';

  // For no-auth or mock mode, return basic info
  if (isDev || isMock) {
    return c.json({
      authenticated: true,
      owner: auth.owner,
      email: auth.email,
      authMode: isDev ? 'no-auth' : 'mock',
    });
  }

  // For Cloudflare Access, fetch full identity
  try {
    const identityUrl = `${c.env.APP_HOST}/cdn-cgi/access/get-identity`;
    const identityResponse = await fetch(identityUrl, {
      headers: {
        Cookie: c.req.header('Cookie') || '',
      },
    });

    if (!identityResponse.ok) {
      // If identity fetch fails, fall back to JWT claims
      return c.json({
        authenticated: true,
        owner: auth.owner,
        email: auth.email,
        authMode: 'cloudflare-access',
      });
    }

    const identity = (await identityResponse.json()) as CloudflareAccessIdentity;

    // Debug: Log full identity to see what CF Access provides
    const logger = getLogger(c);
    logger.debug('Cloudflare Access identity', { identity });

    // Map IDP type to friendly provider name
    const providerMap: Record<string, string> = {
      github: 'GitHub',
      google: 'Google',
      'google-apps': 'Google Workspace',
      azuread: 'Microsoft',
      okta: 'Okta',
      onelogin: 'OneLogin',
      saml: 'SAML',
      oidc: 'OIDC',
    };

    const provider = identity.idp?.type
      ? providerMap[identity.idp.type.toLowerCase()] || identity.idp.type
      : undefined;

    return c.json({
      authenticated: true,
      owner: auth.owner,
      email: identity.email,
      name: identity.name,
      provider,
      geo: identity.geo?.country,
      authMode: 'cloudflare-access',
    });
  } catch (error) {
    const logger = getLogger(c);
    logger.error('Failed to fetch Cloudflare Access identity', error);

    // Fall back to basic auth info
    return c.json({
      authenticated: true,
      owner: auth.owner,
      email: auth.email,
      authMode: 'cloudflare-access',
    });
  }
});

// Mount feature routers
apiRouter.route('/images', imagesRouter);
apiRouter.route('/albums', albumsRouter);
apiRouter.route('/tags', tagsRouter);
apiRouter.route('/keys', keysRouter);

// Favourites routes (includes /images/:id/favourite and /favourites)
apiRouter.route('/', favouritesRouter);
