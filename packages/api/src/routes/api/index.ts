/**
 * PixelFlare CDN - Main API Router
 *
 * Aggregates all feature routers and applies shared middleware
 * Routes: /v1/*
 */

import { apiReference } from '@scalar/hono-api-reference';
import { albumsRouter } from './albums';
import { analyticsRouter } from './analytics';
import { auditLogsRouter } from './audit-logs';
import { backupRouter } from './backup';
import { favouritesRouter } from './favourites';
import { imagesRouter } from './images';
import { keysRouter } from './keys';
import { settingsRouter } from './settings';
import { statusRouter } from './status';
import { tagsRouter } from './tags';
import { getDb } from '@/lib/db';
import { UnauthorizedError, NotFoundError, ValidationError } from '@/lib/errors';
import { createRouter } from '@/lib/router';
import { authMiddleware } from '@/middleware/auth';
import { auditLoggerMiddleware } from '@/middleware/audit-logger';
import { getLogger } from '@/middleware/logging';
import { getImageById, markImageAsUploaded } from '@/services/images';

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

// Configure OpenAPI metadata
apiRouter.doc('/openapi.json', {
  openapi: '3.1.0',
  info: {
    title: 'PixelFlare CDN API',
    version: '1.0.0',
    // @ts-expect-error - summary field is valid in OpenAPI 3.1.0 but not in current type definitions
    summary: 'Self-hosted image CDN with AI-powered organization and variant generation',
    description: `

### TL;DR Quick Start
1. **Authentication**: All API endpoints require authentication (see below)
2. **Create an Image**: POST to \`/images\` to get a signed upload URL
3. **Upload File**: PUT your image to the signed URL
4. **Access via CDN**: Images are served at
  - \`/{owner}/{album}/{filename}\`
  - \`/{owner}/{album}/{filename}/{variant}\`
  - \`/i/{image-id}\`


### Authentication
This API uses:
- **Cloudflare Access**: JWT-based authentication (if enabled)
- **API Keys**: Bearer token authentication for programmatic access

You can generate a key in the PixelFlare app at [Settings > API Keys](https://pixelflare.cc/app/settings/api-keys), or use the \`POST /keys\` endpoint.

## Rate Limiting
Unless otherwise specified, the following rate limits apply:
- API endpoints: 100 requests/minute per user
- CDN endpoints: 1000 requests/minute per IP (does not apply to cached content)
    `,
    termsOfService: 'https://pixelflare.cc/terms',
    contact: {
      name: 'PixelFlare Support',
      url: 'https://github.com/lissy93/pixelflare/issues',
    },
    license: {
      name: 'MIT',
      url: 'https://github.com/lissy93/pixelflare/blob/main/LICENSE',
    },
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
  externalDocs: {
    url: 'https://pixelflare.cc/docs',
    description: 'Full Documentation',
  },
  tags: [
    {
      name: 'Images',
      description: 'The `/images` endpoint covers everything from uploading, retrieving, updating, deleting, and managing image variants.',
    },
    {
      name: 'Albums',
      description: 'Albums let you organise your images into folders. They relate to physical directories on-disk in the bucket, but can also have custom metadata and settings.',
    },
    {
      name: 'Tags',
      description: 'Images can have zero or more tags, to make searching and organisation easier. The tags endpoint let you fetch, create, edit and delete tags, but won\'t affect the images themselves.',
    },
    {
      name: 'Favourites',
      description: 'Mark and retrieve your favorite images for quick access and (where supported) offline viewing.',
    },
    {
      name: 'Analytics',
      description: 'Track CDN usage, bandwidth consumption, and image performance metrics with detailed breakdowns.',
    },
    {
      name: 'API Keys',
      description: 'Manage API keys for programmatic access. Supports scoped permissions and expiration.',
      externalDocs: {
        url: 'https://pixelflare.cc/docs/api/authentication',
        description: 'Authentication Guide',
      },
    },
    {
      name: 'Backup',
      description: 'Configure S3 backup for redundancy. Supports automatic sync and encryption.',
    },
    {
      name: 'Settings',
      description: 'Manage user preferences including theme, language, accessibility options, and default upload settings.',
    },
    {
      name: 'Status',
      description: 'Check API health, service status, and system information.',
    },
  ],
  components: {
    securitySchemes: {
      Bearer: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'API Key',
        description: `API key authentication for all endpoints.

**How to authenticate:**
1. Generate an API key in the PixelFlare app at [Settings > API Keys](https://pixelflare.cc/app/settings/api-keys), or use POST /v1/keys
2. Click the "Authorize" button (lock icon) in the top right of this documentation
3. Enter your API key in the "Bearer" field
4. Click "Authorize" - your key will be included in all "Try It" requests

Your API key will be sent as: \`Authorization: Bearer YOUR_API_KEY\`

**Security:** Keep your API keys secure. Never share them publicly or commit them to version control.`,
      },
    },
  },
});

// Serve interactive API documentation at /docs
const docsConfig = {
  // Theme and layout
  theme: 'purple',
  layout: 'modern',
  darkMode: true,
  defaultOpenAllTags: false,
  showSidebar: true,

  // Metadata for SEO and social sharing
  metaData: {
    title: 'PixelFlare API Documentation',
    description: 'Self-hosted image CDN API with AI-powered organization',
    ogDescription: 'Powerful image hosting and CDN API built on Cloudflare\'s edge network',
    ogTitle: 'PixelFlare CDN API',
    ogImage: 'https://pixelflare.cc/og-image.png',
    twitterCard: 'summary_large_image',
  },
  favicon: 'https://pixelflare.cc/favicon.ico',

  // Search configuration
  searchHotKey: 'k',

  // HTTP client configuration for code examples
  defaultHttpClient: {
    targetKey: 'node',
    clientKey: 'fetch',
  },

  // Hide specific HTTP clients from code examples
  hiddenClients: ['c', 'clojure', 'csharp', 'java', 'kotlin', 'objc', 'ocaml', 'powershell', 'r', 'swift'],

  // Authentication configuration - prominent and easy to use
  authentication: {
    preferredSecurityScheme: 'Bearer',
  },

  // Save authentication between sessions
  persistAuth: true,

  // Show required properties first for better readability
  orderRequiredPropertiesFirst: true,

  // Enable URL-based navigation to specific operations
  pathRouting: {
    basePath: '/api/v1/docs',
  },

  // Expand all responses by default so users can see everything
  expandAllResponses: false,

  // Custom CSS for branding
  customCss: '',
  spec: {
    url: '/api/v1/openapi.json',
  },
};

// @ts-expect-error - spec.url is supported at runtime but not in type definitions
apiRouter.get('/docs', apiReference(docsConfig));
// @ts-expect-error - spec.url is supported at runtime but not in type definitions
apiRouter.get('/docs/', apiReference(docsConfig));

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
    let fileData = await c.req.arrayBuffer();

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
      await putObject(c.env.R2_BUCKET, r2Key, fileData, {
        contentType: imageRecord.content_type || 'application/octet-stream',
        customMetadata: {
          imageId: imageRecord.id,
          owner: imageRecord.owner,
        },
      });

      logger.info('Successfully uploaded to R2', { imageId, r2Key, size: fileData.byteLength });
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

// Apply auth middleware to all API routes (except upload which has its own token auth)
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
apiRouter.route('/status', statusRouter);

// Favourites routes (includes /images/:id/favourite and /favourites)
apiRouter.route('/', favouritesRouter);
