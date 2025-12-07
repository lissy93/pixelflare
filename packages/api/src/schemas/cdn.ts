/**
 * CDN (Image Serving) - OpenAPI Schemas
 * This isn't really part of the API per se,
 * but adding so we document how images can be accessed
 */

import { createRoute, z } from '@hono/zod-openapi';
import { VARIANT_PRESETS } from '@pixflare/config';

// URL path parameters
const OwnerParam = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/)
  .openapi({
    param: {
      name: 'owner',
      in: 'path',
      description: 'Image owner username',
      example: 'alice',
    },
  });

const AlbumParam = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/)
  .openapi({
    param: {
      name: 'album',
      in: 'path',
      description: 'Album slug',
      example: 'vacation-2024',
    },
  });

const FilenameParam = z
  .string()
  .min(1)
  .max(256)
  .openapi({
    param: {
      name: 'filename',
      in: 'path',
      description: 'Image filename (with extension)',
      example: 'sunset.jpg',
    },
  });


const ImageIdParam = z
  .string()
  .length(6)
  .regex(/^[a-zA-Z0-9]+$/)
  .openapi({
    param: {
      name: 'id',
      in: 'path',
      description: 'Short image ID (6 characters)',
      example: 'ab12xy',
    },
  });

// Response schemas
const ImageNotFoundResponse = z.object({
  code: z.literal('NOT_FOUND'),
  message: z.string(),
});

const ImageGoneResponse = z.object({
  code: z.literal('GONE'),
  message: z.string(),
});

const ImageForbiddenResponse = z.object({
  code: z.literal('FORBIDDEN'),
  message: z.string(),
});

const InvalidVariantResponse = z.object({
  code: z.literal('INVALID_VARIANT'),
  message: z.string(),
  details: z.object({
    allowed_variants: z.array(z.string()),
  }),
});

const RateLimitedResponse = z.object({
  code: z.literal('RATE_LIMITED'),
  message: z.string(),
});

// CDN server configurations (separate from API servers)
const cdnServers = [
  {
    url: 'https://pixelflare.cc',
    description: 'Production CDN',
  },
  {
    url: 'http://localhost:8787',
    description: 'Local Development',
  },
];

/**
 * GET /{owner}/{album}/{filename}
 * Serve image at original size
 */
export const serveImageOriginalRoute = createRoute({
  method: 'get',
  path: '/{owner}/{album}/{filename}',
  tags: ['Image Serving'],
  summary: 'Serve image (original)',
  description: `Serve an image at its original size from the CDN.

**Path format:** \`/{owner}/{album}/{filename}\`

**Features:**
- Global edge caching via Cloudflare CDN
- Automatic content-type detection
- Support for private images with authentication
- CORS enabled for cross-origin requests
- ETag support for efficient caching

**Example:**
\`\`\`
https://pixelflare.cc/alice/vacation-2024/sunset.jpg
\`\`\``,
  servers: cdnServers,
  request: {
    params: z.object({
      owner: OwnerParam,
      album: AlbumParam,
      filename: FilenameParam,
    }),
  },
  responses: {
    200: {
      description: 'Image successfully served',
      content: {
        'image/jpeg': { schema: z.any() },
        'image/png': { schema: z.any() },
        'image/webp': { schema: z.any() },
        'image/gif': { schema: z.any() },
        'image/svg+xml': { schema: z.any() },
      },
      headers: z.object({
        'Content-Type': z.string().openapi({ example: 'image/jpeg' }),
        'Cache-Control': z.string().openapi({ example: 'public, max-age=31536000, immutable' }),
        ETag: z.string().openapi({ example: '"abc123"' }),
        'X-Variant-Status': z.string().openapi({ example: 'original' }),
      }),
    },
    403: {
      description: 'Image is private and requires authentication',
      content: {
        'application/json': {
          schema: ImageForbiddenResponse,
        },
      },
    },
    404: {
      description: 'Image not found',
      content: {
        'application/json': {
          schema: ImageNotFoundResponse,
        },
      },
    },
    410: {
      description: 'Image has been deleted',
      content: {
        'application/json': {
          schema: ImageGoneResponse,
        },
      },
    },
  },
});

/**
 * GET /{owner}/{album}/{filename}/{variant}
 * Serve image variant (resized)
 */
export const serveImageVariantRoute = createRoute({
  method: 'get',
  path: '/{owner}/{album}/{filename}/{variant}',
  tags: ['Image Serving'],
  summary: 'Serve image variant (resized)',
  description: `Serve a specific image variant (resized/optimized version) from the CDN.

**Path format:** \`/{owner}/{album}/{filename}/{variant}\`

**Available variants:** ${VARIANT_PRESETS.join(', ')}

**Features:**
- On-demand image transformation (if variant doesn't exist)
- Automatic format optimization (WebP when supported)
- Smart caching (variants are cached after first generation)
- Fallback to original for unsupported formats (e.g., SVG)

**Example:**
\`\`\`
https://pixelflare.cc/alice/vacation-2024/sunset.jpg/w1024
\`\`\`

This will serve a 1024px wide version of the image, automatically generated if it doesn't exist yet.`,
  servers: cdnServers,
  request: {
    params: z.object({
      owner: OwnerParam,
      album: AlbumParam,
      filename: FilenameParam,
      variant: z.enum([...VARIANT_PRESETS] as [string, ...string[]]),
    }),
  },
  responses: {
    200: {
      description: 'Image variant successfully served (or original if variant generation not supported)',
      content: {
        'image/jpeg': { schema: z.any() },
        'image/png': { schema: z.any() },
        'image/webp': { schema: z.any() },
        'image/gif': { schema: z.any() },
      },
      headers: z.object({
        'Content-Type': z.string().openapi({ example: 'image/webp' }),
        'Cache-Control': z.string().openapi({ example: 'public, max-age=31536000, immutable' }),
        ETag: z.string().openapi({ example: '"def456"' }),
        'X-Variant-Status': z
          .enum(['transformed', 'generating', 'original', 'passthrough'])
          .openapi({
            description:
              'Status of variant: transformed (ready), generating (queued), original (fallback), passthrough (unsupported format)',
          }),
        'X-Image-ID': z.string().optional().openapi({ example: 'ab12xy' }),
      }),
    },
    400: {
      description: 'Invalid variant specified',
      content: {
        'application/json': {
          schema: InvalidVariantResponse,
        },
      },
    },
    403: {
      description: 'Image is private and requires authentication',
      content: {
        'application/json': {
          schema: ImageForbiddenResponse,
        },
      },
    },
    404: {
      description: 'Image not found',
      content: {
        'application/json': {
          schema: ImageNotFoundResponse,
        },
      },
    },
    410: {
      description: 'Image has been deleted',
      content: {
        'application/json': {
          schema: ImageGoneResponse,
        },
      },
    },
    429: {
      description: 'Rate limit exceeded for variant generation',
      content: {
        'application/json': {
          schema: RateLimitedResponse,
        },
      },
    },
  },
});

/**
 * GET /i/{id}
 * Serve image by short ID (original)
 */
export const serveImageByIdRoute = createRoute({
  method: 'get',
  path: '/i/{id}',
  tags: ['Image Serving'],
  summary: 'Serve image by ID (original)',
  description: `Serve an image using its short ID. This provides a shorter, cleaner URL format.

**Path format:** \`/i/{id}\`

**Benefits:**
- Shorter URLs (6 characters instead of full path)
- Stable links (unaffected by renames/moves)
- Ideal for sharing and embedding

**Example:**
\`\`\`
https://pixelflare.cc/i/ab12xy
\`\`\``,
  servers: cdnServers,
  request: {
    params: z.object({
      id: ImageIdParam,
    }),
  },
  responses: {
    200: {
      description: 'Image successfully served',
      content: {
        'image/jpeg': { schema: z.any() },
        'image/png': { schema: z.any() },
        'image/webp': { schema: z.any() },
        'image/gif': { schema: z.any() },
        'image/svg+xml': { schema: z.any() },
      },
      headers: z.object({
        'Content-Type': z.string(),
        'Cache-Control': z.string(),
        ETag: z.string(),
        'X-Variant-Status': z.string(),
      }),
    },
    403: {
      description: 'Image is private',
      content: { 'application/json': { schema: ImageForbiddenResponse } },
    },
    404: {
      description: 'Image not found',
      content: { 'application/json': { schema: ImageNotFoundResponse } },
    },
    410: {
      description: 'Image deleted',
      content: { 'application/json': { schema: ImageGoneResponse } },
    },
  },
});

/**
 * GET /i/{id}/{variant}
 * Serve image variant by short ID
 */
export const serveImageVariantByIdRoute = createRoute({
  method: 'get',
  path: '/i/{id}/{variant}',
  tags: ['Image Serving'],
  summary: 'Serve image variant by ID',
  description: `Serve a specific image variant using the short ID format.

**Path format:** \`/i/{id}/{variant}\`

**Example:**
\`\`\`
https://pixelflare.cc/i/ab12xy/w512
\`\`\`

This combines the benefits of short URLs with on-demand image transformation.`,
  servers: cdnServers,
  request: {
    params: z.object({
      id: ImageIdParam,
      variant: z.enum([...VARIANT_PRESETS] as [string, ...string[]]),
    }),
  },
  responses: {
    200: {
      description: 'Image variant served',
      content: {
        'image/jpeg': { schema: z.any() },
        'image/png': { schema: z.any() },
        'image/webp': { schema: z.any() },
      },
      headers: z.object({
        'Content-Type': z.string(),
        'Cache-Control': z.string(),
        'X-Variant-Status': z.string(),
      }),
    },
    400: {
      description: 'Invalid variant',
      content: { 'application/json': { schema: InvalidVariantResponse } },
    },
    403: {
      description: 'Image is private',
      content: { 'application/json': { schema: ImageForbiddenResponse } },
    },
    404: {
      description: 'Image not found',
      content: { 'application/json': { schema: ImageNotFoundResponse } },
    },
    410: {
      description: 'Image deleted',
      content: { 'application/json': { schema: ImageGoneResponse } },
    },
    429: {
      description: 'Rate limited',
      content: { 'application/json': { schema: RateLimitedResponse } },
    },
  },
});
