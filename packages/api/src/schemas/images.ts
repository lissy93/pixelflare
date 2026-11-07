/**
 * Pixelflare CDN - Images API Route Schemas
 *
 * OpenAPI route definitions for image endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { PAGINATION, VARIANT_PRESETS } from '@pixflare/config';
import {
  ImageResourceSchema,
  PaginatedImagesSchema,
  AIAnalysisResourceSchema,
  ErrorResponses,
} from './resources';
import { schemas } from './validation';

// ====================================================================================
// GET /v1/images - List images
// ====================================================================================

export const listImagesRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Images'],
  summary: 'List images',
  description:
    'Returns a paginated list of images with optional filtering by album, tags, search terms, date range, and more. Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  request: {
    query: z.object({
      limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(PAGINATION.MAX_LIMIT)
        .optional()
        .default(PAGINATION.DEFAULT_LIMIT)
        .openapi({
          example: PAGINATION.DEFAULT_LIMIT,
          description: `Number of images to return (max ${PAGINATION.MAX_LIMIT})`,
        }),
      cursor: z.string().optional().openapi({
        example: 'img_xyz789',
        description: 'Pagination cursor from previous response',
      }),
      album: z.string().optional().openapi({
        example: 'vacation-2024',
        description: 'Filter by album slug',
      }),
      tag: z.string().optional().openapi({
        example: 'nature,sunset',
        description: 'Filter by tag(s) - comma-separated for AND logic',
      }),
      search: z.string().optional().openapi({
        example: 'sunset beach',
        description: 'Search by filename, alt text, or tags',
      }),
      sort: z
        .enum(['relevance', 'recent', 'bytes', 'requests'])
        .optional()
        .default('recent')
        .openapi({
          example: 'recent',
          description:
            'Sort order: relevance (if searching), recent (newest first), bytes (largest first), or requests (most requested first, uses offset pagination)',
        }),
      offset: z.coerce.number().optional().openapi({
        example: 0,
        description: 'Offset for pagination (used with sort=requests instead of cursor)',
      }),
      include_deleted: z.coerce.boolean().optional().default(false).openapi({
        example: false,
        description: 'Include soft-deleted images',
      }),
      is_favourited: z.coerce.boolean().optional().openapi({
        example: true,
        description: 'Filter by favourite status',
      }),
      from: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional()
        .openapi({
          example: '2024-01-01',
          description: 'Filter by creation date (start, YYYY-MM-DD)',
        }),
      to: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional()
        .openapi({
          example: '2024-12-31',
          description: 'Filter by creation date (end, YYYY-MM-DD)',
        }),
      include_metadata: z.coerce.boolean().optional().default(true).openapi({
        example: true,
        description:
          'Include tags and favourite status (set to false for better performance when metadata not needed)',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: PaginatedImagesSchema,
        },
      },
      description: 'Paginated list of images',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/images - Create image
// ====================================================================================

export const createImageRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Images'],
  summary: 'Create image',
  description:
    'Creates a new image resource and returns a signed upload URL. PUT the image file to ' +
    'that URL within 1 hour. It needs no other authentication, and works once. ' +
    'Returns 401 if unauthorized.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: schemas.createImage,
        },
      },
    },
  },
  responses: {
    201: {
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
      description: 'Image resource created with upload URL',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    409: ErrorResponses[409],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /v1/images/:id - Get image
// ====================================================================================

export const getImageRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Images'],
  summary: 'Get image',
  description: 'Returns a single image by ID. Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.union([ImageResourceSchema, z.array(ImageResourceSchema)]),
        },
      },
      description: 'Image resource or array of resources (for batch requests)',
    },
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// PATCH /v1/images/:id - Update image
// ====================================================================================

export const updateImageRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Images'],
  summary: 'Update image',
  description:
    'Updates image metadata (filename, album, tags, alt text, etc.). Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
    body: {
      content: {
        'application/json': {
          schema: schemas.updateImage,
        },
      },
    },
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
      description: 'Updated image resource',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    409: ErrorResponses[409],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// DELETE /v1/images/:id - Delete image
// ====================================================================================

export const deleteImageRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Images'],
  summary: 'Delete image',
  description:
    'Soft-deletes an image (marks as deleted but keeps data for recovery). Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['delete'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
      description: 'Image deleted successfully',
    },
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/images/:id/restore - Restore deleted image
// ====================================================================================

export const restoreImageRoute = createRoute({
  method: 'post',
  path: '/{id}/restore',
  tags: ['Images'],
  summary: 'Restore deleted image',
  description: 'Restores a soft-deleted image. Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
      description: 'Restored image resource',
    },
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// DELETE /v1/images/{id}/permanent - Permanently delete image
// ====================================================================================

export const permanentDeleteImageRoute = createRoute({
  method: 'delete',
  path: '/{id}/permanent',
  tags: ['Images'],
  summary: 'Permanently delete image',
  description:
    'Permanently deletes an image from R2 storage and database. ONLY works on images that have already been soft-deleted. Returns 401 if unauthorized, 404 if not found, or 400 if image is not deleted.',
  security: [{ Bearer: ['delete'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            message: z.string(),
          }),
        },
      },
      description: 'Image permanently deleted',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /v1/images/:id/variants - List existing image variants
// ====================================================================================

export const listVariantsRoute = createRoute({
  method: 'get',
  path: '/{id}/variants',
  tags: ['Images'],
  summary: 'List existing image variants',
  description:
    'Returns a list of all existing variants (preset and custom) for an image. Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            preset: z.array(z.string()).openapi({
              description: 'List of preset variants that exist in cache',
              example: ['w800', 'w1024', 'thumb'],
            }),
            custom: z
              .array(
                z.object({
                  key: z.string().openapi({
                    description: 'Variant cache key',
                    example: 'w400-h300-fitcover',
                  }),
                  params: z.record(z.string(), z.union([z.string(), z.number()])).openapi({
                    description: 'Parsed transformation parameters',
                    example: { w: 400, h: 300, fit: 'cover' },
                  }),
                  size: z.number().openapi({
                    description: 'File size in bytes',
                    example: 45632,
                  }),
                  uploaded: z.string().openapi({
                    description: 'Upload timestamp (ISO 8601)',
                    example: '2025-01-13T12:34:56.789Z',
                  }),
                })
              )
              .openapi({
                description: 'List of custom variants that exist in cache',
              }),
          }),
        },
      },
      description: 'List of existing variants',
    },
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/images/:id/variants - Generate image variants
// ====================================================================================

export const generateVariantsRoute = createRoute({
  method: 'post',
  path: '/{id}/variants',
  tags: ['Images'],
  summary: 'Generate image variants',
  description:
    'Triggers generation of image variants (thumbnails, optimized versions) in the background. Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
    body: {
      content: {
        'application/json': {
          schema: z.object({
            variants: z
              .array(z.enum([...VARIANT_PRESETS] as [string, ...string[]]))
              .min(1)
              .openapi({
                example: ['thumbnail', 'preview'],
                description: 'List of variant presets to generate',
              }),
          }),
        },
      },
    },
  },
  responses: {
    202: {
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
      description: 'Variant generation queued',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// DELETE /v1/images/:id/variants/:variantKey - Delete variant
// ====================================================================================

export const deleteVariantRoute = createRoute({
  method: 'delete',
  path: '/{id}/variants/{variantKey}',
  tags: ['Images'],
  summary: 'Delete image variant',
  description:
    'Deletes a specific variant (preset or custom) from R2 storage and invalidates CDN cache. For custom variants, this frees up a slot toward the 100-variant limit. Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
      variantKey: z.string().openapi({
        example: 'w128',
        description:
          'Variant key (preset name like "w128" or custom key like "w800-h600-q80-fitcover")',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean().openapi({ example: true }),
            customVariantCount: z.number().int().optional().openapi({
              description: 'Updated count of custom variants (only for custom variants)',
              example: 42,
            }),
          }),
        },
      },
      description: 'Variant deleted successfully',
    },
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/images/:id/variants/:variantKey/invalidate-cache - Invalidate variant cache
// ====================================================================================

export const invalidateVariantCacheRoute = createRoute({
  method: 'post',
  path: '/{id}/variants/{variantKey}/invalidate-cache',
  tags: ['Images'],
  summary: 'Invalidate variant cache',
  description:
    'Purges CDN cache for a specific variant without deleting it from R2 storage. Useful for forcing regeneration or clearing stale cache. Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
      variantKey: z.string().openapi({
        example: 'w128',
        description:
          'Variant key (preset name like "w128" or custom key like "w800-h600-q80-fitcover")',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean().openapi({ example: true }),
          }),
        },
      },
      description: 'Cache invalidated successfully',
    },
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/images/:id/variants/:variantKey/regenerate - Regenerate variant
// ====================================================================================

export const regenerateVariantRoute = createRoute({
  method: 'post',
  path: '/{id}/variants/{variantKey}/regenerate',
  tags: ['Images'],
  summary: 'Regenerate image variant',
  description:
    'Deletes variant from R2, invalidates cache, and triggers regeneration. For preset variants, queues background generation. For custom variants, returns status indicating manual re-request needed. Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
      variantKey: z.string().openapi({
        example: 'w128',
        description:
          'Variant key (preset name like "w128" or custom key like "w800-h600-q80-fitcover")',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean().openapi({ example: true }),
            status: z.enum(['queued', 'manual']).openapi({
              description:
                'queued: Preset variant generation queued. manual: Custom variant needs manual re-request',
              example: 'queued',
            }),
          }),
        },
      },
      description: 'Variant regeneration initiated',
    },
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/images/:id/complete - Mark upload as complete
// ====================================================================================

export const completeUploadRoute = createRoute({
  method: 'post',
  path: '/{id}/complete',
  tags: ['Images'],
  summary: 'Complete image upload',
  description:
    'Marks an image upload as complete after the file has been uploaded to R2. Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
      description: 'Upload completed successfully',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /v1/images/:id/ai - Get AI analysis
// ====================================================================================

export const getImageAIRoute = createRoute({
  method: 'get',
  path: '/{id}/ai',
  tags: ['Images'],
  summary: 'Get AI analysis for an image',
  description: 'Retrieve AI-generated classification, caption, and metadata for a specific image',
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: AIAnalysisResourceSchema,
        },
      },
      description: 'AI analysis data',
    },
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
    503: ErrorResponses[503],
  },
});

// ====================================================================================
// POST /v1/images/:id/ai/analyze - Trigger AI analysis
// ====================================================================================

export const analyzeImageRoute = createRoute({
  method: 'post',
  path: '/{id}/ai/analyze',
  tags: ['Images'],
  summary: 'Trigger AI analysis for an image',
  description:
    'Manually trigger AI classification, caption generation, and analysis for an image. Useful for testing or reprocessing.',
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: AIAnalysisResourceSchema,
        },
      },
      description: 'AI analysis completed',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
    503: ErrorResponses[503],
  },
});

// ====================================================================================
// POST /v1/images/:id/replace - Replace image file
// ====================================================================================

export const replaceImageRoute = createRoute({
  method: 'post',
  path: '/{id}/replace',
  tags: ['Images'],
  summary: 'Replace image file',
  description:
    'Replace an existing image file with a new one while preserving the image ID, filename, and album. Optionally update metadata (tags, alt text, visibility). Existing variants will be deleted and regenerated. Returns a signed upload URL for the new file. Returns 401 if unauthorized or 404 if not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
    body: {
      content: {
        'application/json': {
          schema: schemas.replaceImage,
        },
      },
    },
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: ImageResourceSchema,
        },
      },
      description: 'Image ready for replacement with upload URL',
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// POST /v1/images/:id/token - Generate access token for encrypted image
// ====================================================================================

export const generateImageTokenRoute = createRoute({
  method: 'post',
  path: '/{id}/token',
  tags: ['Images'],
  summary: 'Generate access token',
  description:
    'Generate a time-limited access token for an encrypted image. Returns 400 if image is not encrypted.',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      id: z.string().min(1).openapi({
        example: 'abc123',
        description: 'Image ID',
      }),
    }),
    body: {
      required: false,
      content: {
        'application/json': {
          schema: z.object({
            variant: z.string().optional().default('original').openapi({
              example: 'thumbnail',
              description: 'Variant to generate token for (default: original)',
            }),
            expires_in: z.number().int().min(300).max(604800).optional().default(3600).openapi({
              example: 3600,
              description: 'Token lifetime in seconds (min: 5min, max: 7 days, default: 1 hour)',
            }),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: z.object({
            token: z.string(),
            url: z.string(),
            expires_at: z.string(),
            variant: z.string(),
          }),
        },
      },
      description: 'Access token generated successfully',
    },
    400: {
      description: 'Image not encrypted or invalid parameters',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
          }),
        },
      },
    },
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    500: ErrorResponses[500],
  },
});
