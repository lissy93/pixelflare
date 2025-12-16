/**
 * Pixelflare CDN - Main API Router
 *
 * Aggregates all feature routers and applies shared middleware
 * Routes: /v1/*
 */

import { authjsUsers, authjsAccounts } from '@database';
import { apiReference } from '@scalar/hono-api-reference';
import { eq } from 'drizzle-orm';
import { cdnRouter } from '../cdn';
import { albumsRouter } from './albums';
import { analyticsRouter } from './analytics';
import { auditLogsRouter } from './audit-logs';
import { backupRouter } from './backup';
import { customDomainRouter } from './custom-domain';
import { encryptionRouter } from './encryption';
import { favouritesRouter } from './favourites';
import { imagesRouter } from './images';
import { keysRouter } from './keys';
import { profileRouter } from './profile';
import { publicRouter } from './public';
import { settingsRouter } from './settings';
import { statusRouter } from './status';
import { tagsRouter } from './tags';
import { getDb } from '@/lib/db';
import { UnauthorizedError, NotFoundError, ValidationError } from '@/lib/errors';
import { createRouter } from '@/lib/router';
import { auditLoggerMiddleware } from '@/middleware/audit-logger';
import { authMiddleware } from '@/middleware/auth';
import { getLogger } from '@/middleware/logging';
import { getImageById, markImageAsUploaded } from '@/services/images';
import { registerSecurityScheme, openApiConfig, scalarConfig } from '@/utils/api-docs-config';

// Cloudflare Access Identity structure
interface CloudflareAccessIdentity {
  email?: string;
  name?: string;
  idp?: {
    type?: string;
  };
  geo?: {
    country?: string;
  };
}

export const apiRouter = createRouter();

// Register Bearer security scheme
registerSecurityScheme(apiRouter);

// Configure OpenAPI metadata
apiRouter.doc('/openapi.json', openApiConfig);

// Serve interactive API documentation at /docs
type ScalarConfig = Parameters<typeof apiReference>[0];
const docsHandler = apiReference(scalarConfig as ScalarConfig);
apiRouter.get('/docs', docsHandler);
apiRouter.get('/docs/', docsHandler);

/**
 * PUT /upload/:id - Upload file to R2 (with token authentication)
 * This endpoint uses token auth instead of the standard auth middleware
 */
apiRouter.put('/upload/:id', async (c) => {
  const logger = getLogger(c);
  const imageId = c.req.param('id');

  try {
    const token = c.req.query('token');

    if (!token) {
      throw new UnauthorizedError('Missing upload token');
    }

    // Verify the upload token with HMAC signature
    const { verifyUploadToken } = await import('@/lib/storage');
    const isValid = await verifyUploadToken(token, imageId, c.env.UPLOAD_TOKEN_SECRET);
    if (!isValid) {
      throw new UnauthorizedError('Invalid or expired upload token');
    }

    // Get the image record to determine the R2 key
    const db = getDb(c.env.DB);
    const imageRecord = await getImageById(db, imageId);

    if (!imageRecord) {
      throw new NotFoundError('Image not found quite yet');
    }

    // Get the file from the request body
    let fileData: ArrayBuffer | Uint8Array = await c.req.arrayBuffer();

    if (!fileData || fileData.byteLength === 0) {
      throw new ValidationError('No file data provided', {
        imageId,
        receivedBytes: fileData?.byteLength || 0,
      });
    }

    // Validate file size
    const contentLength = c.req.header('content-length');
    if (contentLength) {
      const size = parseInt(contentLength, 10);
      if (size > 100 * 1024 * 1024) {
        // 100MB limit
        throw new ValidationError('File too large', {
          maxSize: '100MB',
          receivedSize: `${Math.round(size / 1024 / 1024)}MB`,
        });
      }
    }

    // Strip EXIF metadata if requested
    if (imageRecord.strip_metadata && imageRecord.content_type === 'image/jpeg') {
      try {
        const { stripJpegMetadata } = await import('@/lib/image-processing');
        const originalSize = fileData.byteLength;
        fileData = stripJpegMetadata(fileData);
        logger.debug('Stripped EXIF metadata from JPEG', {
          imageId,
          originalSize,
          processedSize: fileData.byteLength,
        });
      } catch (err) {
        // If metadata stripping fails, log but continue with original
        logger.warn('Failed to strip EXIF metadata, uploading original', {
          imageId,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    // Encrypt image if requested
    let encryptionMetadataJson: string | null = null;
    if (imageRecord.is_encrypted === 1 && imageRecord.key_version && c.env.ENCRYPTION_ROOT_KEY) {
      try {
        const {
          getTMK,
          generateCEK,
          wrapCEK,
          encryptImageBytes,
          buildEncryptionMetadata,
        } = await import('@/lib/encryption');

        const tmk = await getTMK(
          imageRecord.owner,
          imageRecord.key_version,
          c.env.KV_CACHE as any,
          c.env.ENCRYPTION_ROOT_KEY
        );

        if (!tmk) {
          throw new ValidationError('Encryption key not found', {
            reason: `TMK v${imageRecord.key_version} not found for owner ${imageRecord.owner}`,
            imageId,
          });
        }

        const cek = generateCEK();
        const aad = { owner: imageRecord.owner, id: imageRecord.id, variant: null };
        const wrappedCEK = await wrapCEK(cek, tmk, aad);
        const { ciphertext, iv } = await encryptImageBytes(new Uint8Array(fileData), cek, aad);

        const metadata = buildEncryptionMetadata(
          iv,
          wrappedCEK,
          imageRecord.key_version,
          aad,
          imageRecord.content_type || 'application/octet-stream'
        );
        encryptionMetadataJson = JSON.stringify(metadata);

        fileData = ciphertext;

        logger.debug('Encrypted image bytes', {
          imageId,
          kver: imageRecord.key_version,
          originalSize: fileData.byteLength,
        });
      } catch (err) {
        logger.error('Failed to encrypt image', err, { imageId });
        throw new ValidationError('Encryption failed', {
          reason: err instanceof Error ? err.message : 'Unknown encryption error',
          imageId,
        });
      }
    }

    // Build the R2 key
    const { buildR2Key } = await import('@pixflare/shared/urls');
    const r2Key = buildR2Key(imageRecord.owner, imageRecord.album_slug, imageRecord.filename);

    logger.debug('Uploading to R2', {
      imageId,
      r2Key,
      size: fileData.byteLength,
      contentType: imageRecord.content_type,
      metadataStripped: imageRecord.strip_metadata,
    });

    // Check if R2_BUCKET is available
    if (!c.env.R2_BUCKET) {
      logger.error('R2_BUCKET binding not available', undefined, { imageId });
      throw new ValidationError('Storage not configured', {
        reason: 'R2_BUCKET binding missing',
        hint: 'Check wrangler configuration and Terraform bindings',
      });
    }

    // Upload to R2
    const { putObject } = await import('@/lib/storage');
    try {
      const customMetadata: Record<string, string> = {
        imageId: imageRecord.id,
        owner: imageRecord.owner,
      };

      if (encryptionMetadataJson) {
        customMetadata.encryption = encryptionMetadataJson;
      }

      await putObject(c.env.R2_BUCKET, r2Key, fileData, {
        contentType: imageRecord.content_type || 'application/octet-stream',
        customMetadata,
      });

      logger.info('Successfully uploaded to R2', { imageId, r2Key, size: fileData.byteLength, encrypted: !!encryptionMetadataJson });
    } catch (r2Error) {
      logger.error('R2 upload failed', r2Error, {
        imageId,
        r2Key,
        size: fileData.byteLength,
      });

      throw new ValidationError('Failed to upload to storage', {
        reason: r2Error instanceof Error ? r2Error.message : 'Unknown R2 error',
        hint: 'Check R2 bucket permissions and configuration',
        imageId,
      });
    }

    // Mark image as uploaded in database
    try {
      await markImageAsUploaded(db, imageId);
    } catch (dbError) {
      logger.error('Failed to mark image as uploaded in database', dbError, { imageId });
      throw new ValidationError('Upload succeeded but database update failed', {
        reason: dbError instanceof Error ? dbError.message : 'Unknown database error',
        imageId,
      });
    }

    return c.json({ success: true, message: 'File uploaded successfully', imageId }, 200);
  } catch (error) {
    // Re-throw ApiErrors as-is
    if (error instanceof UnauthorizedError || error instanceof NotFoundError || error instanceof ValidationError) {
      throw error;
    }

    // Log and wrap unexpected errors
    logger.error('Unexpected upload error', error, { imageId });
    throw new ValidationError('Upload failed', {
      reason: error instanceof Error ? error.message : 'Unknown error',
      imageId,
    });
  }
});

// Mount public router BEFORE auth middleware (no authentication required)
apiRouter.route('/public/users', publicRouter);

// Apply auth middleware to all API routes (except upload and public routes)
// Auth middleware handles all modes: no-auth, mock auth, and real auth
apiRouter.use('*', authMiddleware);

// Apply audit logger middleware (after auth, so we have user context)
// This logs all mutations (POST/PUT/PATCH/DELETE) to the audit log
apiRouter.use('*', auditLoggerMiddleware);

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
  const authMode = c.env.AUTH_MODE || 'cloudflare';
  const isMock = c.env.MOCK_AUTH_ENABLED === 'true';

  // For mock mode, return basic info
  if (isMock) {
    return c.json({
      authenticated: true,
      owner: auth.owner,
      email: auth.email,
      authMode: 'mock',
    });
  }

  // For Auth.js mode, fetch user info from database
  if (authMode === 'authjs') {
    try {
      const db = getDb(c.env.DB);

      // Find user by email
      const userResult = await db
        .select({
          id: authjsUsers.id,
          name: authjsUsers.name,
          email: authjsUsers.email,
          image: authjsUsers.image,
        })
        .from(authjsUsers)
        .where(eq(authjsUsers.email, auth.email || ''))
        .limit(1);

      if (userResult.length === 0) {
        return c.json({
          authenticated: true,
          owner: auth.owner,
          email: auth.email,
          authMode: 'authjs',
        });
      }

      const user = userResult[0];

      // Get provider info from accounts table
      const accountResult = await db
        .select({
          provider: authjsAccounts.provider,
        })
        .from(authjsAccounts)
        .where(eq(authjsAccounts.userId, user.id))
        .limit(1);

      const providerMap: Record<string, string> = {
        github: 'GitHub',
        google: 'Google',
      };

      const provider = accountResult.length > 0
        ? providerMap[accountResult[0].provider] || accountResult[0].provider
        : undefined;

      return c.json({
        authenticated: true,
        owner: auth.owner,
        email: user.email,
        name: user.name,
        image: user.image,
        provider,
        authMode: 'authjs',
      });
    } catch (error) {
      const logger = getLogger(c);
      logger.error('Failed to fetch Auth.js user info', error);

      return c.json({
        authenticated: true,
        owner: auth.owner,
        email: auth.email,
        authMode: 'authjs',
      });
    }
  }

  // For no-auth mode (development)
  if (authMode === 'none' || (!c.env.CF_ACCESS_AUD || c.env.CF_ACCESS_AUD === 'dev')) {
    return c.json({
      authenticated: true,
      owner: auth.owner,
      email: auth.email,
      authMode: 'no-auth',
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

    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- Response.json() returns any, assertion is needed
    const identity = (await identityResponse.json()) as CloudflareAccessIdentity;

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
apiRouter.route('/analytics', analyticsRouter);
apiRouter.route('/audit-logs', auditLogsRouter);
apiRouter.route('/backup', backupRouter);
apiRouter.route('/settings', settingsRouter);
apiRouter.route('/profile', profileRouter);
apiRouter.route('/custom-domain', customDomainRouter);
apiRouter.route('/encryption', encryptionRouter);
apiRouter.route('/status', statusRouter);

// Favourites routes (includes /images/:id/favourite and /favourites)
apiRouter.route('/', favouritesRouter);

// CDN routes (for OpenAPI documentation only - actual serving happens at root level)
// Note: These routes are mounted here to include them in the OpenAPI spec
// The actual CDN serving is handled by cdnRouter mounted on the main app at '/'
apiRouter.route('/', cdnRouter);
