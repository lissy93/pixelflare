/**
 * Pixelflare CDN - OpenAPI Response Schemas
 *
 * Zod schemas for API responses used in OpenAPI documentation.
 * These schemas define the structure of JSON responses returned by the API.
 */

import { z } from '@hono/zod-openapi';
import { VARIANT_PRESETS } from '@pixflare/config';

/**
 * Error Response Schema
 * Standard error response format across all endpoints
 */
export const ErrorResponseSchema = z
  .object({
    code: z.string().openapi({
      example: 'VALIDATION_ERROR',
      description: 'Machine-readable error code',
    }),
    message: z.string().openapi({
      example: 'Request validation failed',
      description: 'Human-readable error message',
    }),
    details: z
      .record(z.string(), z.any())
      .optional()
      .openapi({
        example: { filename: 'Filename is required' },
        description: 'Additional error details (field-specific validation errors)',
      }),
  })
  .openapi('ErrorResponse');

/**
 * Standard Error Responses
 * Reusable error response definitions for common HTTP status codes
 */
export const ErrorResponses = {
  400: {
    description: 'Bad Request - Invalid input or validation error',
    content: {
      'application/json': {
        schema: ErrorResponseSchema,
        examples: {
          validation: {
            summary: 'Validation error',
            value: {
              code: 'VALIDATION_ERROR',
              message: 'Request validation failed',
              details: {
                filename: 'Filename is required',
                album: 'Album must be a valid slug',
              },
            },
          },
          invalidFormat: {
            summary: 'Invalid format',
            value: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid file format',
              details: {
                contentType: 'image/gif not supported',
                allowed: ['image/jpeg', 'image/png', 'image/webp'],
              },
            },
          },
        },
      },
    },
  },
  401: {
    description: 'Unauthorised - Authentication required',
    content: {
      'application/json': {
        schema: ErrorResponseSchema,
        examples: {
          noToken: {
            summary: 'Missing authentication',
            value: {
              code: 'UNAUTHORIZED',
              message: 'Authentication required',
            },
          },
          invalidToken: {
            summary: 'Invalid token',
            value: {
              code: 'UNAUTHORIZED',
              message: 'Invalid or expired authentication token',
            },
          },
        },
      },
    },
  },
  403: {
    description: 'Forbidden - Insufficient permissions',
    content: {
      'application/json': {
        schema: ErrorResponseSchema,
        examples: {
          forbidden: {
            summary: 'Insufficient permissions',
            value: {
              code: 'FORBIDDEN',
              message: 'You do not have permission to access this resource',
            },
          },
          ownerMismatch: {
            summary: 'Resource owned by another user',
            value: {
              code: 'FORBIDDEN',
              message: 'Cannot modify resources owned by other users',
            },
          },
        },
      },
    },
  },
  404: {
    description: 'Not Found - Resource does not exist',
    content: {
      'application/json': {
        schema: ErrorResponseSchema,
        examples: {
          notFound: {
            summary: 'Resource not found',
            value: {
              code: 'NOT_FOUND',
              message: 'The requested resource was not found',
            },
          },
          imageNotFound: {
            summary: 'Image not found',
            value: {
              code: 'NOT_FOUND',
              message: 'Image not found',
              details: {
                imageId: 'img_abc123',
              },
            },
          },
        },
      },
    },
  },
  409: {
    description: 'Conflict - Resource already exists',
    content: {
      'application/json': {
        schema: ErrorResponseSchema,
        examples: {
          duplicate: {
            summary: 'Resource already exists',
            value: {
              code: 'CONFLICT',
              message: 'An image with this filename already exists in the album',
              details: {
                filename: 'sunset.jpg',
                album: 'vacation-2024',
              },
            },
          },
        },
      },
    },
  },
  429: {
    description: 'Too Many Requests - Rate limit exceeded',
    content: {
      'application/json': {
        schema: ErrorResponseSchema,
        examples: {
          rateLimit: {
            summary: 'Rate limit exceeded',
            value: {
              code: 'RATE_LIMIT_EXCEEDED',
              message: 'Rate limit exceeded. Try again in 60 seconds.',
              details: {
                limit: 100,
                window: '1 minute',
                retryAfter: 60,
              },
            },
          },
        },
      },
    },
    headers: z.object({
      'X-RateLimit-Limit': z.string().openapi({
        description: 'Maximum requests allowed per window',
        example: '100',
      }),
      'X-RateLimit-Remaining': z.string().openapi({
        description: 'Remaining requests in current window',
        example: '0',
      }),
      'X-RateLimit-Reset': z.string().openapi({
        description: 'Unix timestamp when the rate limit resets',
        example: '1704067200',
      }),
      'Retry-After': z.string().openapi({
        description: 'Seconds until the rate limit resets',
        example: '60',
      }),
    }),
  },
  500: {
    description: 'Internal Server Error - Unexpected server error',
    content: {
      'application/json': {
        schema: ErrorResponseSchema,
        examples: {
          serverError: {
            summary: 'Internal error',
            value: {
              code: 'INTERNAL_ERROR',
              message: 'An unexpected error occurred. Please try again later.',
            },
          },
        },
      },
    },
  },
  503: {
    description: 'Service Unavailable - Service temporarily unavailable',
    content: {
      'application/json': {
        schema: ErrorResponseSchema,
        examples: {
          maintenance: {
            summary: 'Service unavailable',
            value: {
              code: 'SERVICE_UNAVAILABLE',
              message: 'Service temporarily unavailable. Please try again later.',
            },
          },
        },
      },
    },
  },
} as const;

/**
 * Image Resource Schema
 * Complete image resource with metadata, URLs, and status
 */
export const ImageResourceSchema = z
  .object({
    id: z.string().openapi({
      example: 'img_abc123',
      description: 'Unique image identifier',
    }),
    owner: z.string().openapi({
      example: 'user@example.com',
      description: 'Owner email address',
    }),
    filename: z.string().openapi({
      example: 'sunset.jpg',
      description: 'Image filename with extension',
    }),
    album: z.string().openapi({
      example: 'vacation-2024',
      description: 'Album slug this image belongs to',
    }),
    tags: z.array(z.string()).openapi({
      example: ['nature', 'sunset', 'beach'],
      description: 'Tags associated with this image',
    }),
    urls: z
      .object({
        default: z.string().url().openapi({
          example: 'https://cdn.pixelflare.cc/user/vacation/sunset.jpg/thumb',
          description: 'Default CDN URL (usually thumbnail variant)',
        }),
        variants: z.record(z.string(), z.string()).openapi({
          example: {
            thumb: 'https://cdn.pixelflare.cc/user/vacation/sunset.jpg/thumb',
            large: 'https://cdn.pixelflare.cc/user/vacation/sunset.jpg/large',
          },
          description: 'URLs for available image variants',
        }),
        original: z.string().openapi({
          example: 'r2://user/vacation/sunset.jpg',
          description: 'R2 storage path for original image',
        }),
      })
      .openapi({
        description: 'Image URLs for different variants',
      }),
    upload: z
      .object({
        upload_url: z.string().url().openapi({
          example: 'https://api.pixelflare.cc/v1/upload/img_abc123?token=eyJ...',
          description: 'Temporary upload URL (only present on image creation)',
        }),
        expires_at: z.string().datetime().openapi({
          example: '2025-11-10T23:00:00.000Z',
          description: 'Upload URL expiration timestamp',
        }),
      })
      .nullable()
      .openapi({
        description: 'Upload details (only present immediately after image creation)',
      }),
    info: z
      .object({
        content_type: z.string().nullable().openapi({
          example: 'image/jpeg',
          description: 'MIME type of the image',
        }),
        size_bytes: z.number().int().nullable().openapi({
          example: 1048576,
          description: 'File size in bytes',
        }),
        width: z.number().int().nullable().openapi({
          example: 1920,
          description: 'Image width in pixels',
        }),
        height: z.number().int().nullable().openapi({
          example: 1080,
          description: 'Image height in pixels',
        }),
      })
      .openapi({
        description: 'Image file information',
      }),
    status: z
      .object({
        uploaded: z.boolean().openapi({
          example: true,
          description: 'Whether the image file has been uploaded to storage',
        }),
        deleted_at: z.string().datetime().nullable().openapi({
          example: null,
          description: 'Soft delete timestamp (null if not deleted)',
        }),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        variants_ready: z.array(z.enum(VARIANT_PRESETS as any)).openapi({
          example: ['thumb', 'large'],
          description: 'List of image variants that have been generated',
        }),
      })
      .openapi({
        description: 'Image status information',
      }),
    alt: z.string().nullable().openapi({
      example: 'A beautiful sunset over the ocean',
      description: 'Alt text for accessibility',
    }),
    nsfw: z.boolean().openapi({
      example: false,
      description: 'Whether image contains NSFW content',
    }),
    license: z.string().openapi({
      example: 'cc-by',
      description: 'Image license type',
    }),
    visibility: z.string().openapi({
      example: 'public',
      description: 'Image visibility setting',
    }),
    expiration_date: z.string().datetime().nullable().openapi({
      example: null,
      description: 'Auto-delete expiration date (null for permanent)',
    }),
    is_private: z.boolean().openapi({
      example: false,
      description: 'Whether image requires authentication to view',
    }),
    is_favourited: z.boolean().openapi({
      example: false,
      description: 'Whether the current user has favourited this image',
    }),
    created_at: z.string().datetime().openapi({
      example: '2025-11-10T22:00:00.000Z',
      description: 'Image creation timestamp',
    }),
    updated_at: z.string().datetime().openapi({
      example: '2025-11-10T22:00:00.000Z',
      description: 'Last update timestamp',
    }),
  })
  .openapi('ImageResource');

/**
 * Album Resource Schema
 * Album information with image count
 */
export const AlbumResourceSchema = z
  .object({
    album: z.string().openapi({
      example: 'vacation-2024',
      description: 'Album slug (unique identifier)',
    }),
    title: z.string().openapi({
      example: 'Summer Vacation 2024',
      description: 'Human-readable album title',
    }),
    description: z.string().nullable().openapi({
      example: 'Photos from our summer vacation',
      description: 'Album description',
    }),
    count: z.number().int().openapi({
      example: 42,
      description: 'Number of images in this album',
    }),
    created_at: z.string().datetime().openapi({
      example: '2025-11-10T22:00:00.000Z',
      description: 'Album creation timestamp',
    }),
    updated_at: z.string().datetime().openapi({
      example: '2025-11-10T22:00:00.000Z',
      description: 'Last update timestamp',
    }),
    cover_url: z.string().url().nullable().optional().openapi({
      example: 'https://cdn.pixelflare.cc/user/vacation/cover.jpg/thumb',
      description: 'URL of album cover image (if set)',
    }),
    color: z.string().nullable().optional().openapi({
      example: 'blue',
      description: 'Palette colour name used for the album icon (if set)',
    }),
    is_favourited: z.boolean().optional().openapi({
      example: true,
      description: 'Whether the album is favourited, favourites are listed first',
    }),
  })
  .openapi('AlbumResource');

/**
 * Tag Resource Schema
 * Tag information with usage count
 */
export const TagResourceSchema = z
  .object({
    tag: z.string().openapi({
      example: 'nature',
      description: 'Tag slug (unique identifier)',
    }),
    description: z.string().nullable().optional().openapi({
      example: 'Photos of natural landscapes and wildlife',
      description: 'Tag description',
    }),
    color: z.string().nullable().optional().openapi({
      example: '#22c55e',
      description: 'Tag color in hex format',
    }),
    count: z.number().int().openapi({
      example: 156,
      description: 'Number of images with this tag',
    }),
    created_at: z.string().datetime().optional().openapi({
      example: '2025-11-10T22:00:00.000Z',
      description: 'Tag creation timestamp',
    }),
    updated_at: z.string().datetime().optional().openapi({
      example: '2025-11-10T22:00:00.000Z',
      description: 'Last update timestamp',
    }),
  })
  .openapi('TagResource');

/**
 * API Key Resource Schema
 * API key information (key value only shown on creation)
 */
export const ApiKeyResourceSchema = z
  .object({
    key_id: z.string().openapi({
      example: 'key_abc123',
      description: 'Unique key identifier',
    }),
    key: z.string().optional().openapi({
      example: 'pxf_1234567890abcdef1234567890abcdef',
      description: 'API key value (only present on creation, store securely!)',
    }),
    scopes: z.array(z.string()).openapi({
      example: ['read', 'write'],
      description: 'Permissions granted to this API key',
    }),
    name: z.string().nullable().openapi({
      example: 'CI/CD Pipeline Key',
      description: 'Human-readable key name',
    }),
    expires_at: z.string().datetime().nullable().openapi({
      example: '2026-11-10T22:00:00.000Z',
      description: 'Key expiration timestamp (null for no expiration)',
    }),
    last_used_at: z.string().datetime().nullable().openapi({
      example: '2025-11-10T21:00:00.000Z',
      description: 'Last time this key was used',
    }),
    revoked_at: z.string().datetime().nullable().openapi({
      example: null,
      description: 'Key revocation timestamp (null if active)',
    }),
    created_at: z.string().datetime().openapi({
      example: '2025-11-10T22:00:00.000Z',
      description: 'Key creation timestamp',
    }),
    allowed_ips: z
      .array(z.string())
      .nullable()
      .openapi({
        example: ['192.168.1.1', '10.0.0.0/24'],
        description: 'IP addresses or CIDR ranges allowed to use this key (null allows all)',
      }),
  })
  .openapi('ApiKeyResource');

/**
 * Paginated Response Schema
 * Generic paginated list response
 */
export const createPaginatedSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.object({
    data: z.array(itemSchema).openapi({
      description: 'Array of items in this page',
    }),
    next_cursor: z.string().nullable().openapi({
      example: 'img_xyz789',
      description: 'Cursor for next page (null if no more pages)',
    }),
  });

/**
 * Paginated Images Response
 */
export const PaginatedImagesSchema =
  createPaginatedSchema(ImageResourceSchema).openapi('PaginatedImages');

/**
 * Paginated Albums Response
 */
export const PaginatedAlbumsSchema =
  createPaginatedSchema(AlbumResourceSchema).openapi('PaginatedAlbums');

/**
 * Paginated Tags Response
 */
export const PaginatedTagsSchema =
  createPaginatedSchema(TagResourceSchema).openapi('PaginatedTags');

/**
 * Paginated API Keys Response
 */
export const PaginatedApiKeysSchema =
  createPaginatedSchema(ApiKeyResourceSchema).openapi('PaginatedApiKeys');

/**
 * Success Response (Generic)
 * Used for successful operations with no data payload
 */
export const SuccessResponseSchema = z
  .object({
    success: z.boolean().openapi({
      example: true,
      description: 'Operation success indicator',
    }),
    message: z.string().openapi({
      example: 'File uploaded successfully',
      description: 'Success message',
    }),
  })
  .openapi('SuccessResponse');

/**
 * Usage Stats Resource Schema
 * User's overall usage statistics including storage, bandwidth, and requests
 */
export const UsageStatsResourceSchema = z
  .object({
    enabled: z.boolean().openapi({
      example: true,
      description: 'Whether analytics is enabled for this account',
    }),
    period: z
      .object({
        start: z
          .string()
          .openapi({ example: '2025-10-23', description: 'Period start date (YYYY-MM-DD)' }),
        end: z
          .string()
          .openapi({ example: '2025-11-22', description: 'Period end date (YYYY-MM-DD)' }),
        days: z.number().int().openapi({ example: 30, description: 'Number of days in period' }),
      })
      .openapi({ description: 'Time period for the statistics' }),
    storage: z
      .object({
        total_images: z
          .number()
          .int()
          .openapi({ example: 156, description: 'Total number of images stored' }),
        total_bytes: z
          .number()
          .int()
          .openapi({ example: 104857600, description: 'Total storage used in bytes' }),
      })
      .openapi({ description: 'Storage usage statistics' }),
    bandwidth: z
      .object({
        total_bytes: z
          .number()
          .int()
          .openapi({ example: 524288000, description: 'Total bandwidth used in bytes' }),
        by_day: z
          .array(
            z.object({
              date: z.string().openapi({ example: '2025-11-22', description: 'Date (YYYY-MM-DD)' }),
              bytes: z
                .number()
                .int()
                .openapi({ example: 10485760, description: 'Bandwidth in bytes for this day' }),
            })
          )
          .optional()
          .openapi({ description: 'Daily bandwidth breakdown' }),
        by_format_by_day: z
          .array(
            z.object({
              date: z.string().openapi({ example: '2025-11-22', description: 'Date (YYYY-MM-DD)' }),
              format: z.string().openapi({
                example: 'webp',
                description: 'Format (webp, avif, jpeg, or original)',
              }),
              bytes: z.number().int().openapi({
                example: 5242880,
                description: 'Bandwidth in bytes for this format on this day',
              }),
            })
          )
          .optional()
          .openapi({ description: 'Daily bandwidth breakdown by format' }),
      })
      .openapi({ description: 'Bandwidth usage statistics' }),
    requests: z
      .object({
        total_count: z
          .number()
          .int()
          .openapi({ example: 1543, description: 'Total number of CDN requests' }),
        by_day: z
          .array(
            z.object({
              date: z.string().openapi({ example: '2025-11-22', description: 'Date (YYYY-MM-DD)' }),
              count: z
                .number()
                .int()
                .openapi({ example: 52, description: 'Request count for this day' }),
            })
          )
          .optional()
          .openapi({ description: 'Daily request count breakdown' }),
        by_format: z
          .record(z.string(), z.number())
          .optional()
          .openapi({
            example: { original: 425, webp: 892, avif: 226 },
            description: 'Request count breakdown by format',
          }),
      })
      .openapi({ description: 'Request count statistics' }),
  })
  .openapi('UsageStatsResource');

/**
 * Usage Limit Info Schema
 * User's usage limit and quota information
 */
export const UsageLimitInfoSchema = z
  .object({
    enabled: z.boolean().openapi({
      example: true,
      description: 'Whether usage limits are enabled',
    }),
    current: z.number().int().openapi({
      example: 245,
      description: 'Current number of images uploaded',
    }),
    limit: z.number().int().nullable().openapi({
      example: 1000,
      description: 'Maximum images allowed for user plan (null = unlimited)',
    }),
    percentage: z.number().openapi({
      example: 24.5,
      description: 'Usage percentage (0-100+)',
    }),
    plan: z.string().openapi({
      example: 'free',
      description: 'User plan tier (free, starter, pro, unlimited)',
    }),
    grace_percentage: z.number().openapi({
      example: 1,
      description: 'Grace buffer percentage over limit',
    }),
  })
  .openapi('UsageLimitInfo');

/**
 * Image Stats Resource Schema
 * Per-image consumption statistics with variant and country breakdown
 */
export const ImageStatsResourceSchema = z
  .object({
    enabled: z.boolean().openapi({
      example: true,
      description: 'Whether analytics is enabled for this account',
    }),
    image_id: z.string().openapi({
      example: 'img_abc123',
      description: 'Image identifier',
    }),
    period: z
      .object({
        start: z
          .string()
          .openapi({ example: '2025-10-23', description: 'Period start date (YYYY-MM-DD)' }),
        end: z
          .string()
          .openapi({ example: '2025-11-22', description: 'Period end date (YYYY-MM-DD)' }),
        days: z.number().int().openapi({ example: 30, description: 'Number of days in period' }),
      })
      .openapi({ description: 'Time period for the statistics' }),
    bandwidth: z
      .object({
        total_bytes: z
          .number()
          .int()
          .openapi({ example: 15728640, description: 'Total bandwidth for this image' }),
        by_variant: z.record(z.string(), z.number()).openapi({
          example: { thumb: 2097152, w1024: 10485760, original: 3145728 },
          description: 'Bandwidth breakdown by variant',
        }),
        by_format: z.record(z.string(), z.number()).openapi({
          example: { original: 5242880, webp: 8388608, avif: 2097152 },
          description: 'Bandwidth breakdown by format',
        }),
        by_day: z
          .array(
            z.object({
              date: z.string().openapi({ example: '2025-11-22', description: 'Date (YYYY-MM-DD)' }),
              bytes: z
                .number()
                .int()
                .openapi({ example: 524288, description: 'Bandwidth for this day' }),
            })
          )
          .optional()
          .openapi({ description: 'Daily bandwidth breakdown' }),
      })
      .openapi({ description: 'Bandwidth statistics for this image' }),
    requests: z
      .object({
        total_count: z
          .number()
          .int()
          .openapi({ example: 89, description: 'Total requests for this image' }),
        by_variant: z.record(z.string(), z.number()).openapi({
          example: { thumb: 45, w1024: 32, original: 12 },
          description: 'Request count breakdown by variant',
        }),
        by_format: z.record(z.string(), z.number()).openapi({
          example: { original: 28, webp: 48, avif: 13 },
          description: 'Request count breakdown by format',
        }),
        by_country: z
          .record(z.string(), z.number())
          .optional()
          .openapi({
            example: { US: 42, GB: 23, DE: 15, XX: 9 },
            description: 'Request count breakdown by country (ISO codes, XX for unknown)',
          }),
        by_day: z
          .array(
            z.object({
              date: z.string().openapi({ example: '2025-11-22', description: 'Date (YYYY-MM-DD)' }),
              count: z
                .number()
                .int()
                .openapi({ example: 8, description: 'Request count for this day' }),
            })
          )
          .optional()
          .openapi({ description: 'Daily request count breakdown' }),
      })
      .openapi({ description: 'Request statistics for this image' }),
  })
  .openapi('ImageStatsResource');

/**
 * AI Analysis Resource Schema
 * AI-generated classification, caption, and metadata for an image
 */
export const AIAnalysisResourceSchema = z
  .object({
    image_id: z.string().openapi({ example: 'abc123def456', description: 'Image ID' }),
    labels: z.array(z.string()).openapi({
      example: ['cat', 'animal', 'pet'],
      description: 'Classification labels',
    }),
    label_scores: z.array(z.number()).openapi({
      example: [0.95, 0.87, 0.82],
      description: 'Confidence scores for each label (0-1)',
    }),
    caption: z.string().nullable().openapi({
      example: 'A fluffy orange cat sitting on a windowsill',
      description: 'AI-generated caption describing the image',
    }),
    colors: z
      .array(
        z.object({
          r: z.number().int().min(0).max(255).openapi({ example: 255, description: 'Red (0-255)' }),
          g: z
            .number()
            .int()
            .min(0)
            .max(255)
            .openapi({ example: 128, description: 'Green (0-255)' }),
          b: z.number().int().min(0).max(255).openapi({ example: 64, description: 'Blue (0-255)' }),
          percentage: z.number().openapi({ example: 42.5, description: 'Percentage of image' }),
        })
      )
      .openapi({ description: 'Dominant colors extracted from the image' }),
    nsfw_score: z.number().nullable().openapi({
      example: 0.02,
      description: 'NSFW content score (0-1, higher = more likely NSFW)',
    }),
    nsfw_flagged: z.boolean().openapi({
      example: false,
      description: 'Whether the image was flagged as NSFW',
    }),
    model_version: z.string().openapi({
      example: 'resnet-50',
      description: 'AI model version used for analysis',
    }),
    processing_time_ms: z.number().openapi({
      example: 1250,
      description: 'Time taken to process the image (milliseconds)',
    }),
    created_at: z.string().openapi({
      example: '2025-11-22T10:30:00Z',
      description: 'When the analysis was created',
    }),
  })
  .openapi('AIAnalysisResource');
