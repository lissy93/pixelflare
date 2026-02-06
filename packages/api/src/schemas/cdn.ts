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
      description:
        'Image filename (with extension). Supports format conversion by changing/adding extension (e.g., sunset.jpg → sunset.webp)',
      example: 'sunset.jpg',
    },
  });

const ImageIdParam = z
  .string()
  .min(6)
  .max(20) // 6 chars ID + dot + up to 5 char extension (e.g., .webp, .jpeg)
  .regex(/^[a-zA-Z0-9]{6,14}$|^[a-zA-Z0-9]{6,14}\.[a-zA-Z0-9]{1,5}$/)
  .openapi({
    param: {
      name: 'id',
      in: 'path',
      description:
        'Short image ID (6 characters). Supports format conversion by appending extension (e.g., ab12xy → ab12xy.webp)',
      example: 'ab12xy',
    },
  });

// Custom transformation query parameters
const CustomTransformQueryParams = z.object({
  w: z.coerce
    .number()
    .int()
    .min(1)
    .max(4096)
    .optional()
    .openapi({
      param: { name: 'w', in: 'query', description: 'Width in pixels (1-4096)', example: 800 },
    }),
  h: z.coerce
    .number()
    .int()
    .min(1)
    .max(4096)
    .optional()
    .openapi({
      param: { name: 'h', in: 'query', description: 'Height in pixels (1-4096)', example: 600 },
    }),
  fit: z
    .enum(['scale-down', 'contain', 'cover', 'crop', 'pad', 'squeeze'])
    .optional()
    .openapi({
      param: { name: 'fit', in: 'query', description: 'Resize fit mode', example: 'cover' },
    }),
  q: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .openapi({
      param: { name: 'q', in: 'query', description: 'Quality (1-100)', example: 85 },
    }),
  f: z
    .enum(['auto', 'avif', 'webp', 'jpeg', 'baseline-jpeg', 'png'])
    .optional()
    .openapi({
      param: { name: 'f', in: 'query', description: 'Output format', example: 'webp' },
    }),
  g: z
    .enum(['auto', 'center', 'left', 'right', 'top', 'bottom', 'face'])
    .optional()
    .openapi({
      param: { name: 'g', in: 'query', description: 'Gravity/focus point', example: 'auto' },
    }),
  trim: z
    .string()
    .optional()
    .openapi({
      param: {
        name: 'trim',
        in: 'query',
        description: 'Crop margins (e.g., top:10,left:20)',
        example: 'top:10,left:20',
      },
    }),
  blur: z.coerce
    .number()
    .int()
    .min(1)
    .max(250)
    .optional()
    .openapi({
      param: { name: 'blur', in: 'query', description: 'Blur radius (1-250)', example: 10 },
    }),
  sharpen: z.coerce
    .number()
    .int()
    .min(0)
    .max(10)
    .optional()
    .openapi({
      param: { name: 'sharpen', in: 'query', description: 'Sharpen amount (0-10)', example: 5 },
    }),
  br: z.coerce
    .number()
    .min(0.5)
    .max(2.0)
    .optional()
    .openapi({
      param: { name: 'br', in: 'query', description: 'Brightness (0.5-2.0)', example: 1.2 },
    }),
  co: z.coerce
    .number()
    .min(0.5)
    .max(2.0)
    .optional()
    .openapi({
      param: { name: 'co', in: 'query', description: 'Contrast (0.5-2.0)', example: 1.1 },
    }),
  sat: z.coerce
    .number()
    .min(0)
    .max(2.0)
    .optional()
    .openapi({
      param: { name: 'sat', in: 'query', description: 'Saturation (0-2.0)', example: 1.0 },
    }),
  gam: z.coerce
    .number()
    .min(0.5)
    .max(2.0)
    .optional()
    .openapi({
      param: { name: 'gam', in: 'query', description: 'Gamma (0.5-2.0)', example: 1.0 },
    }),
  r: z
    .enum(['0', '90', '180', '270'])
    .optional()
    .openapi({
      param: {
        name: 'r',
        in: 'query',
        description: 'Rotation angle (0, 90, 180, 270)',
        example: '90',
      },
    }),
  flip: z
    .enum(['h', 'v', 'hv'])
    .optional()
    .openapi({
      param: {
        name: 'flip',
        in: 'query',
        description: 'Flip direction (h=horizontal, v=vertical, hv=both)',
        example: 'h',
      },
    }),
  bg: z
    .string()
    .regex(/^[0-9a-fA-F]{6}$/)
    .optional()
    .openapi({
      param: {
        name: 'bg',
        in: 'query',
        description: 'Background color (hex without #)',
        example: 'ffffff',
      },
    }),
  meta: z
    .enum(['keep', 'copyright', 'none'])
    .optional()
    .openapi({
      param: { name: 'meta', in: 'query', description: 'Metadata handling', example: 'none' },
    }),
  segment: z
    .enum(['foreground'])
    .optional()
    .openapi({
      param: {
        name: 'segment',
        in: 'query',
        description:
          'AI-powered background removal. Output will have transparent background (use PNG/WebP format)',
        example: 'foreground',
      },
    }),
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
 * Serve image at original size or with custom transformations
 */
export const serveImageOriginalRoute = createRoute({
  method: 'get',
  path: '/{owner}/{album}/{filename}',
  tags: ['Image Serving'],
  summary: 'Serve image (original or custom transform)',
  description: `Serve an image at its original size or apply custom transformations via query parameters.

**Path format:** \`/{owner}/{album}/{filename}\`

**Features:**
- Global edge caching via Cloudflare CDN
- Automatic content-type detection
- Support for private images with authentication
- CORS enabled for cross-origin requests
- ETag support for efficient caching
- Custom transformations via query parameters (w, h, fit, q, f, g, etc.)
- Format conversion via extension (e.g., .webp, .avif)

**Examples:**
\`\`\`
https://pixelflare.cc/alice/vacation-2024/sunset.jpg
https://pixelflare.cc/alice/vacation-2024/sunset.jpg?w=800&h=600&fit=cover&q=85
https://pixelflare.cc/alice/vacation-2024/sunset.webp (format conversion)
https://pixelflare.cc/alice/vacation-2024/cloud.png.avif (convert PNG to AVIF)
\`\`\``,
  servers: cdnServers,
  request: {
    params: z.object({
      owner: OwnerParam,
      album: AlbumParam,
      filename: FilenameParam,
    }),
    query: CustomTransformQueryParams,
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
    429: {
      description: 'Too many custom transformation requests',
      content: {
        'application/json': {
          schema: RateLimitedResponse,
        },
      },
    },
  },
});

/**
 * GET /{owner}/{album}/{filename}/{variant}
 * Serve image variant (resized) or apply custom transformations
 */
export const serveImageVariantRoute = createRoute({
  method: 'get',
  path: '/{owner}/{album}/{filename}/{variant}',
  tags: ['Image Serving'],
  summary: 'Serve image variant or custom transform',
  description: `Serve a specific image variant (resized/optimized version) or apply custom transformations via query parameters.

**Path format:** \`/{owner}/{album}/{filename}/{variant}\`

**Available variants:** ${VARIANT_PRESETS.join(', ')}

**Features:**
- On-demand image transformation (if variant doesn't exist)
- Automatic format optimization (WebP when supported)
- Smart caching (variants are cached after first generation)
- Fallback to original for unsupported formats (e.g., SVG)
- Custom transformations via query parameters override variant preset
- Format conversion via extension (e.g., .webp, .avif)

**Examples:**
\`\`\`
https://pixelflare.cc/alice/vacation-2024/sunset.jpg/w1024
https://pixelflare.cc/alice/vacation-2024/sunset.jpg/w1024?blur=10&sharpen=5
https://pixelflare.cc/alice/vacation-2024/sunset.webp/w1024 (format conversion + resize)
https://pixelflare.cc/alice/vacation-2024/photo.png.avif/thumb (convert to AVIF thumbnail)
\`\`\`

When query params are provided, they override the variant preset.`,
  servers: cdnServers,
  request: {
    params: z.object({
      owner: OwnerParam,
      album: AlbumParam,
      filename: FilenameParam,
      variant: z.enum([...VARIANT_PRESETS] as [string, ...string[]]),
    }),
    query: CustomTransformQueryParams,
  },
  responses: {
    200: {
      description:
        'Image variant successfully served (or original if variant generation not supported)',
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
 * Serve image by short ID (original or custom transform)
 */
export const serveImageByIdRoute = createRoute({
  method: 'get',
  path: '/i/{id}',
  tags: ['Image Serving'],
  summary: 'Serve image by ID (original or custom)',
  description: `Serve an image using its short ID, with optional custom transformations.

**Path format:** \`/i/{id}\`

**Benefits:**
- Shorter URLs (6 characters instead of full path)
- Stable links (unaffected by renames/moves)
- Ideal for sharing and embedding
- Custom transformations via query parameters
- Format conversion via extension (e.g., .webp, .avif)

**Examples:**
\`\`\`
https://pixelflare.cc/i/ab12xy
https://pixelflare.cc/i/ab12xy?w=400&h=300&fit=cover
https://pixelflare.cc/i/ab12xy.webp (format conversion)
https://pixelflare.cc/i/ab12xy.avif?w=800 (AVIF format + resize)
\`\`\``,
  servers: cdnServers,
  request: {
    params: z.object({
      id: ImageIdParam,
    }),
    query: CustomTransformQueryParams,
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
    429: {
      description: 'Too many custom transformation requests',
      content: { 'application/json': { schema: RateLimitedResponse } },
    },
  },
});

/**
 * GET /i/{id}/{variant}
 * Serve image variant by short ID with optional custom transformations
 */
export const serveImageVariantByIdRoute = createRoute({
  method: 'get',
  path: '/i/{id}/{variant}',
  tags: ['Image Serving'],
  summary: 'Serve image variant by ID (with optional custom)',
  description: `Serve a specific image variant using the short ID format, with optional custom transformations.

**Path format:** \`/i/{id}/{variant}\`

**Examples:**
\`\`\`
https://pixelflare.cc/i/ab12xy/w512
https://pixelflare.cc/i/ab12xy/w512?sharpen=5&q=90
https://pixelflare.cc/i/ab12xy.webp/w512 (format conversion + resize)
https://pixelflare.cc/i/ab12xy.avif/thumb (convert to AVIF thumbnail)
\`\`\`

This combines the benefits of short URLs with on-demand image transformation. Query params override variant preset. Format conversion supported via extension.`,
  servers: cdnServers,
  request: {
    params: z.object({
      id: ImageIdParam,
      variant: z.enum([...VARIANT_PRESETS] as [string, ...string[]]),
    }),
    query: CustomTransformQueryParams,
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
