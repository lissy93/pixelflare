/**
 * PixelFlare CDN - Request Validation
 *
 * Type-safe request validation using Zod schemas with security checks.
 * Schemas include OpenAPI metadata for automatic API documentation generation.
 */

import { z } from '@hono/zod-openapi';
import type { Context } from 'hono';
import {
  MAX_FILE_SIZE,
  MAX_IMAGE_DESCRIPTION_LENGTH,
  MAX_ALBUM_SLUG_LENGTH,
  MAX_ALBUM_TITLE_LENGTH,
  MAX_ALBUM_DESCRIPTION_LENGTH,
  MAX_TAG_DESCRIPTION_LENGTH,
  MAX_API_KEY_EXPIRATION_DAYS,
  type LicenseKey,
} from '@pixflare/config';
import { ValidationError } from './errors';
import {
  validateFilename,
  validateSlug,
  validateContentType,
  sanitizeText,
} from './security-validation';

/**
 * Valid license keys (excluding 'none' which gets preprocessed to undefined)
 */
const VALID_LICENSE_KEYS: [LicenseKey, ...LicenseKey[]] = [
  'all-rights-reserved',
  'cc0',
  'pd',
  'cc-by',
  'cc-by-sa',
  'cc-by-nc',
  'cc-by-nc-sa',
  'cc-by-nd',
  'cc-by-nc-nd',
  'mit',
  'apache-2.0',
  'gpl-3.0',
];

/**
 * Validate request body against a Zod schema
 * Throws ValidationError if validation fails
 */
export async function validateBody<T extends z.ZodTypeAny>(
  c: Context,
  schema: T
): Promise<z.infer<T>> {
  try {
    const body = await c.req.json();
    return schema.parse(body);
  } catch (error) {
    if (error instanceof z.ZodError) {
      // Format Zod errors into a readable format
      const details = error.issues.reduce(
        (acc: Record<string, string>, err) => {
          const field = err.path.join('.');
          // eslint-disable-next-line security/detect-object-injection -- Safe: field is from Zod validation path
          acc[field] = err.message;
          return acc;
        },
        {} as Record<string, string>
      );

      throw new ValidationError('Request validation failed', { errors: details });
    }

    // If JSON parsing failed
    throw new ValidationError('Invalid JSON body');
  }
}

/**
 * Validate query parameters against a Zod schema
 */
export function validateQuery<T extends z.ZodTypeAny>(c: Context, schema: T): z.infer<T> {
  try {
    const query = c.req.query();
    return schema.parse(query);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const details = error.issues.reduce(
        (acc: Record<string, string>, err) => {
          const field = err.path.join('.');
          // eslint-disable-next-line security/detect-object-injection -- Safe: field is from Zod validation path
          acc[field] = err.message;
          return acc;
        },
        {} as Record<string, string>
      );

      throw new ValidationError('Query validation failed', { errors: details });
    }

    throw new ValidationError('Invalid query parameters');
  }
}

/**
 * Common validation schemas
 */
export const schemas = {
  // Pagination
  pagination: z.object({
    limit: z.coerce.number().int().min(1).max(200).optional().default(50),
    cursor: z.string().optional(),
  }),

  // ID parameter
  id: z.object({
    id: z.string().min(1),
  }),

  // Slug parameter
  slug: z.object({
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9-]+$/, 'Must be lowercase letters, numbers, and hyphens'),
  }),

  // Image creation
  createImage: z
    .object({
      filename: z
        .string()
        .min(1)
        .max(255)
        .transform((val) => validateFilename(val))
        .openapi({
          example: 'sunset.jpg',
          description: 'Image filename with extension (automatically validated for security)',
        }),
      content_type: z
        .string()
        .optional()
        .transform((val) => (val ? validateContentType(val) : undefined))
        .openapi({
          example: 'image/jpeg',
          description: 'MIME type of the image (optional, detected from file if not provided)',
        }),
      size_bytes: z
        .number()
        .int()
        .positive()
        .optional()
        .refine(
          (val) => !val || (val > 0 && val <= MAX_FILE_SIZE),
          `File size must be between 1 byte and ${MAX_FILE_SIZE / 1024 / 1024}MB`
        )
        .openapi({
          example: 1048576,
          description: `File size in bytes (optional, max ${MAX_FILE_SIZE / 1024 / 1024}MB)`,
        }),
      width: z
        .number()
        .int()
        .positive()
        .optional()
        .openapi({
          example: 1920,
          description: 'Image width in pixels (optional, extracted from file)',
        }),
      height: z
        .number()
        .int()
        .positive()
        .optional()
        .openapi({
          example: 1080,
          description: 'Image height in pixels (optional, extracted from file)',
        }),
      album: z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .optional()
        .transform((val) => (val ? validateSlug(val, MAX_ALBUM_SLUG_LENGTH) : undefined))
        .openapi({
          example: 'vacation-2024',
          description: 'Album slug to organize the image (defaults to "images" if not provided)',
        }),
      tags: z
        .array(z.string())
        .optional()
        .openapi({
          example: ['nature', 'sunset', 'beach'],
          description: 'Tags for categorizing the image (optional)',
        }),
      strip_metadata: z
        .boolean()
        .optional()
        .openapi({
          example: true,
          description: 'Whether to strip EXIF metadata from the image (optional)',
        }),
      alt: z
        .string()
        .max(MAX_IMAGE_DESCRIPTION_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_IMAGE_DESCRIPTION_LENGTH) : undefined))
        .openapi({
          example: 'A stunning sunset over the Pacific Ocean',
          description: 'Alt text for accessibility (optional)',
        }),
      nsfw: z
        .boolean()
        .optional()
        .openapi({
          example: false,
          description: 'Whether the image is NSFW (Not Safe For Work) (optional)',
        }),
      license: z
        .preprocess(
          (val) => (!val || val === 'none' ? undefined : val),
          z.enum(VALID_LICENSE_KEYS).optional()
        )
        .openapi({
          example: 'cc-by',
          description: 'Image license type (optional)',
        }),
      visibility: z.enum(['public', 'private']).optional().openapi({
        example: 'public',
        description: 'Image visibility setting (optional, defaults to public)',
      }),
      expiration: z
        .string()
        .optional()
        .openapi({
          example: '30d',
          description: 'Expiration duration key (optional, e.g., "7d", "30d", "never")',
        }),
      turnstile_token: z.string().optional().openapi({
        example: 'eyJ...',
        description: 'Cloudflare Turnstile token for bot protection (optional)',
      }),
    })
    .openapi('CreateImageRequest'),

  // Image update
  updateImage: z
    .object({
      filename: z
        .string()
        .min(1)
        .max(255)
        .optional()
        .transform((val) => (val ? validateFilename(val) : undefined))
        .openapi({
          example: 'renamed-sunset.jpg',
          description: 'Updated filename (old URLs will redirect via aliases)',
        }),
      album: z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .optional()
        .transform((val) => (val ? validateSlug(val, MAX_ALBUM_SLUG_LENGTH) : undefined))
        .openapi({
          example: 'nature-photos',
          description: 'Move image to a different album',
        }),
      tags: z
        .array(z.string())
        .optional()
        .openapi({
          example: ['nature', 'ocean'],
          description: 'Updated tags (replaces all existing tags)',
        }),
      alt: z
        .string()
        .max(MAX_IMAGE_DESCRIPTION_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_IMAGE_DESCRIPTION_LENGTH) : undefined))
        .openapi({
          example: 'An even more stunning sunset over the Pacific',
          description: 'Updated alt text for accessibility',
        }),
      nsfw: z
        .boolean()
        .optional()
        .openapi({
          example: false,
          description: 'Updated NSFW flag',
        }),
      license: z
        .preprocess(
          (val) => (!val || val === 'none' ? undefined : val),
          z.enum(VALID_LICENSE_KEYS).optional()
        )
        .openapi({
          example: 'cc-by-sa',
          description: 'Updated license type',
        }),
      visibility: z.enum(['public', 'private']).optional().openapi({
        example: 'private',
        description: 'Updated visibility setting',
      }),
      expiration: z
        .string()
        .optional()
        .openapi({
          example: 'never',
          description: 'Updated expiration duration key',
        }),
      is_private: z
        .boolean()
        .optional()
        .openapi({
          example: false,
          description: 'Updated privacy setting',
        }),
    })
    .openapi('UpdateImageRequest'),

  // Album creation
  createAlbum: z
    .object({
      album: z
        .string()
        .min(1)
        .max(MAX_ALBUM_SLUG_LENGTH)
        .regex(/^[a-z0-9-]+$/, 'Must be lowercase letters, numbers, and hyphens')
        .transform((val) => validateSlug(val, MAX_ALBUM_SLUG_LENGTH))
        .openapi({
          example: 'vacation-2024',
          description: 'Album slug (unique identifier, lowercase alphanumeric with hyphens)',
        }),
      title: z
        .string()
        .min(1)
        .max(MAX_ALBUM_TITLE_LENGTH)
        .transform((val) => sanitizeText(val, MAX_ALBUM_TITLE_LENGTH))
        .openapi({
          example: 'Summer Vacation 2024',
          description: 'Human-readable album title',
        }),
      description: z
        .string()
        .max(MAX_ALBUM_DESCRIPTION_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_ALBUM_DESCRIPTION_LENGTH) : undefined))
        .openapi({
          example: 'Photos from our summer vacation to Hawaii',
          description: 'Album description (optional)',
        }),
    })
    .openapi('CreateAlbumRequest'),

  // Album update
  updateAlbum: z
    .object({
      title: z
        .string()
        .min(1)
        .max(MAX_ALBUM_TITLE_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_ALBUM_TITLE_LENGTH) : undefined))
        .openapi({
          example: 'Updated Vacation Photos',
          description: 'Updated album title',
        }),
      description: z
        .string()
        .max(MAX_ALBUM_DESCRIPTION_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_ALBUM_DESCRIPTION_LENGTH) : undefined))
        .openapi({
          example: 'Updated description',
          description: 'Updated album description',
        }),
    })
    .openapi('UpdateAlbumRequest'),

  // Tag creation
  createTag: z
    .object({
      tag: z.string().min(1).max(50).openapi({
        example: 'nature',
        description: 'Tag name (will be normalized to lowercase slug)',
      }),
      description: z
        .string()
        .max(MAX_TAG_DESCRIPTION_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_TAG_DESCRIPTION_LENGTH) : undefined))
        .openapi({
          example: 'Photos of natural landscapes and wildlife',
          description: 'Tag description (optional)',
        }),
      color: z
        .string()
        .regex(
          /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/,
          'Must be a valid hex color code (#RGB or #RRGGBB)'
        )
        .optional()
        .openapi({
          example: '#4CAF50',
          description: 'Hex color code for the tag (optional)',
        }),
    })
    .openapi('CreateTagRequest'),

  // Tag update
  updateTag: z
    .object({
      description: z
        .string()
        .max(MAX_TAG_DESCRIPTION_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_TAG_DESCRIPTION_LENGTH) : undefined))
        .openapi({
          example: 'Updated tag description',
          description: 'Updated tag description',
        }),
      color: z
        .string()
        .regex(
          /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/,
          'Must be a valid hex color code (#RGB or #RRGGBB)'
        )
        .optional()
        .openapi({
          example: '#2196F3',
          description: 'Updated hex color code for the tag (optional)',
        }),
    })
    .openapi('UpdateTagRequest'),

  // API key creation
  createApiKey: z
    .object({
      name: z.string().min(1).max(100).optional().openapi({
        example: 'CI/CD Pipeline Key',
        description: 'Human-readable key name (optional)',
      }),
      scopes: z
        .array(z.enum(['read', 'write', 'delete']))
        .min(1)
        .openapi({
          example: ['read', 'write'],
          description: 'Permissions granted to this API key (at least one required)',
        }),
      expires_in_days: z
        .number()
        .int()
        .min(1)
        .max(MAX_API_KEY_EXPIRATION_DAYS)
        .optional()
        .openapi({
          example: 90,
          description: `Number of days until key expires (optional, max ${MAX_API_KEY_EXPIRATION_DAYS})`,
        }),
    })
    .openapi('CreateApiKeyRequest'),

  // Variant generation
  generateVariants: z
    .object({
      variants: z
        .array(z.string())
        .min(1)
        .openapi({
          example: ['thumb', 'large', 'square'],
          description: 'List of variant presets to generate',
        }),
    })
    .openapi('GenerateVariantsRequest'),
};
