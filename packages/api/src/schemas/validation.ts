/**
 * Pixelflare CDN - Request Validation
 *
 * Type-safe request validation using Zod schemas with security checks.
 * Schemas include OpenAPI metadata for automatic API documentation generation.
 */

import { z } from '@hono/zod-openapi';
import type { Context } from 'hono';
import {
  MAX_FILE_SIZE,
  MAX_ALT_TEXT_LENGTH,
  MAX_ALBUM_SLUG_LENGTH,
  MAX_ALBUM_TITLE_LENGTH,
  MAX_COLOR_LENGTH,
  MAX_ALBUM_DESCRIPTION_LENGTH,
  MAX_TAG_DESCRIPTION_LENGTH,
  MAX_API_KEY_EXPIRATION_DAYS,
  MAX_API_KEY_NAME_LENGTH,
  MAX_FILENAME_LEN,
  PAGINATION,
  MAX_VARIANT_NAME_LENGTH,
  EXPIRATION_OPTIONS,
  type LicenseKey,
} from '@pixflare/config';
import { ValidationError } from '@/lib/errors';
import {
  validateFilename,
  validateSlug,
  validateContentType,
  sanitizeText,
} from '@/lib/security-validation';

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

/** License schema that accepts both preset keys and custom license references */
const licenseSchema = z.preprocess(
  (val) => (!val || val === 'none' ? undefined : val),
  z
    .union([
      z.enum(VALID_LICENSE_KEYS),
      z.string().regex(/^custom:[a-z0-9_-]+$/, 'Invalid custom license reference'),
    ])
    .optional()
);

/** Expiry preset. never was in older docs, so it still works as forever */
export const expirationSchema = z
  .preprocess(
    (val) => (val === 'never' ? 'forever' : val),
    z.enum(EXPIRATION_OPTIONS.map((opt) => opt.key))
  )
  .optional();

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
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(PAGINATION.MAX_LIMIT)
      .optional()
      .default(PAGINATION.DEFAULT_LIMIT)
      .openapi({
        description: 'Number of items per page',
        example: PAGINATION.DEFAULT_LIMIT,
      }),
    cursor: z.string().optional().openapi({
      description: 'Pagination cursor from previous response',
      example: 'img_xyz789',
    }),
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

  // Owner parameter (for public profiles and other owner-based routes)
  ownerParam: z
    .string()
    .min(1, 'Owner cannot be empty')
    .max(255, 'Owner exceeds maximum length')
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      'Owner must contain only alphanumeric characters, hyphens, and underscores'
    ),

  // Album slug parameter (similar to owner, but for album slugs)
  albumSlugParam: z
    .string()
    .min(1, 'Album slug cannot be empty')
    .max(MAX_ALBUM_SLUG_LENGTH, 'Album slug exceeds maximum length')
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      'Album slug must contain only alphanumeric characters, hyphens, and underscores'
    ),

  // Image creation
  createImage: z
    .object({
      filename: z
        .string()
        .min(1)
        .max(MAX_FILENAME_LEN)
        .transform((val) => validateFilename(val))
        .openapi({
          example: 'sunset.jpg',
          description: 'Your image filename with extension',
        }),
      content_type: z
        .string()
        .optional()
        .transform((val) => (val ? validateContentType(val) : undefined))
        .openapi({
          example: 'image/jpeg',
          description: "MIME type - we'll detect it if you don't provide it",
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
          description: `File size in bytes - max ${MAX_FILE_SIZE / 1024 / 1024}MB`,
        }),
      width: z.number().int().positive().optional().openapi({
        example: 1920,
        description: "Width in pixels - we'll extract this from your file",
      }),
      height: z.number().int().positive().optional().openapi({
        example: 1080,
        description: "Height in pixels - we'll extract this too",
      }),
      album: z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .optional()
        .transform((val) => (val ? validateSlug(val, MAX_ALBUM_SLUG_LENGTH) : undefined))
        .openapi({
          example: 'vacation-2024',
          description: 'Album to file the image in - defaults to "images"',
        }),
      tags: z
        .array(z.string())
        .optional()
        .openapi({
          example: ['nature', 'sunset', 'beach'],
          description: 'Tags for organising your images',
        }),
      strip_metadata: z.boolean().optional().openapi({
        example: true,
        description: 'Remove EXIF data from the image',
      }),
      alt: z
        .string()
        .max(MAX_ALT_TEXT_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_ALT_TEXT_LENGTH) : undefined))
        .openapi({
          example: 'A stunning sunset over the Pacific Ocean',
          description: 'Alt text for accessibility',
        }),
      nsfw: z.boolean().optional().openapi({
        example: false,
        description: 'Is this image NSFW?',
      }),
      license: licenseSchema.openapi({
        example: 'cc-by',
        description: 'License for your image',
      }),
      visibility: z.enum(['public', 'private', 'unlisted']).optional().openapi({
        example: 'public',
        description:
          'Who can see this? public (show in "all images" + accessible to anyone), unlisted (in album if album is public + accessible with link), or private (never on profile + owner only). Defaults to unlisted',
      }),
      expiration: expirationSchema.openapi({
        example: '1week',
        description: 'How long until it expires and is deleted. Defaults to forever',
      }),
      encrypt: z.boolean().optional().openapi({
        example: false,
        description: 'Encrypt image at rest with AES-256-GCM',
      }),
      embed_license: z.boolean().optional().openapi({
        example: false,
        description: 'Embed license information in file metadata (XMP/IPTC/EXIF)',
      }),
      turnstile_token: z.string().optional().openapi({
        example: 'eyJ...',
        description: 'Cloudflare Turnstile token for bot protection',
      }),
    })
    .openapi('CreateImageRequest'),

  // Image update
  updateImage: z
    .object({
      filename: z
        .string()
        .min(1)
        .max(MAX_FILENAME_LEN)
        .optional()
        .transform((val) => (val ? validateFilename(val) : undefined))
        .openapi({
          example: 'renamed-sunset.jpg',
          description: 'Rename the file - old URLs will redirect',
        }),
      album: z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .optional()
        .transform((val) => (val ? validateSlug(val, MAX_ALBUM_SLUG_LENGTH) : undefined))
        .openapi({
          example: 'nature-photos',
          description: 'Move to a different album',
        }),
      tags: z
        .array(z.string())
        .optional()
        .openapi({
          example: ['nature', 'ocean'],
          description: 'Replace all tags with these ones',
        }),
      alt: z
        .string()
        .max(MAX_ALT_TEXT_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_ALT_TEXT_LENGTH) : undefined))
        .openapi({
          example: 'An even more stunning sunset over the Pacific',
          description: 'Update the alt text',
        }),
      nsfw: z.boolean().optional().openapi({
        example: false,
        description: 'Change NSFW status',
      }),
      license: licenseSchema.openapi({
        example: 'cc-by-sa',
        description: 'Change the license',
      }),
      visibility: z.enum(['public', 'private', 'unlisted']).optional().openapi({
        example: 'private',
        description:
          'Change visibility - public (show in "all images" + accessible to anyone), unlisted (in album if album is public + accessible with link), or private (never on profile + owner only)',
      }),
      expiration: expirationSchema.openapi({
        example: 'forever',
        description: 'Change when it expires, counted from now. forever removes the expiry',
      }),
      is_private: z.boolean().optional().openapi({
        example: false,
        description: 'Alternative way to set privacy',
      }),
      embed_license: z.boolean().optional().openapi({
        example: false,
        description: 'Whether to embed license in file metadata on next upload/replace',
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
          description: 'Slug for the album - lowercase letters, numbers, hyphens',
        }),
      title: z
        .string()
        .min(1)
        .max(MAX_ALBUM_TITLE_LENGTH)
        .transform((val) => sanitizeText(val, MAX_ALBUM_TITLE_LENGTH))
        .openapi({
          example: 'Summer Vacation 2024',
          description: 'Display name for the album',
        }),
      description: z
        .string()
        .max(MAX_ALBUM_DESCRIPTION_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_ALBUM_DESCRIPTION_LENGTH) : undefined))
        .openapi({
          example: 'Photos from our summer vacation to Hawaii',
          description: 'What this album is about',
        }),
      permission: z.enum(['public', 'private']).optional().openapi({
        example: 'private',
        description: 'Public profile permission - public or private. Defaults to private',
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
          description: 'New name for the album',
        }),
      description: z
        .string()
        .max(MAX_ALBUM_DESCRIPTION_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_ALBUM_DESCRIPTION_LENGTH) : undefined))
        .openapi({
          example: 'Updated description',
          description: 'New description',
        }),
      permission: z.enum(['public', 'private']).optional().openapi({
        example: 'public',
        description: 'Change public profile permission',
      }),
      color: z.string().max(MAX_COLOR_LENGTH).nullable().optional().openapi({
        example: 'blue',
        description: 'Palette colour name for the album icon, null to clear',
      }),
      is_favourited: z.boolean().optional().openapi({
        example: true,
        description: 'Whether the album is favourited, favourites are listed first',
      }),
    })
    .openapi('UpdateAlbumRequest'),

  // Tag creation
  createTag: z
    .object({
      tag: z.string().min(1).max(50).openapi({
        example: 'nature',
        description: "Tag name - I'll convert it to lowercase",
      }),
      description: z
        .string()
        .max(MAX_TAG_DESCRIPTION_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_TAG_DESCRIPTION_LENGTH) : undefined))
        .openapi({
          example: 'Photos of natural landscapes and wildlife',
          description: 'What this tag means',
        }),
      color: z.string().optional().openapi({
        example: 'red',
        description: 'Colour for this tag - uses Tailwind colour names',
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
          description: 'New description for this tag',
        }),
      color: z.string().optional().openapi({
        example: 'pink',
        description: 'New colour - use Tailwind colour names',
      }),
    })
    .openapi('UpdateTagRequest'),

  // API key creation
  createApiKey: z
    .object({
      name: z.string().min(1).max(MAX_API_KEY_NAME_LENGTH).optional().openapi({
        example: 'CI/CD Pipeline Key',
        description: 'Name to help you remember what this key is for',
      }),
      scopes: z
        .array(z.enum(['read', 'write', 'delete']))
        .min(1)
        .openapi({
          example: ['read', 'write'],
          description: 'What can this key do? Pick at least one',
        }),
      expires_in_days: z
        .number()
        .int()
        .min(1)
        .max(MAX_API_KEY_EXPIRATION_DAYS)
        .optional()
        .openapi({
          example: 90,
          description: `Days until expiry - max ${MAX_API_KEY_EXPIRATION_DAYS}`,
        }),
      allowed_ips: z
        .array(z.string())
        .optional()
        .openapi({
          example: ['192.168.1.1', '10.0.0.0/24'],
          description: 'Limit to specific IPs or CIDR ranges - leave empty to allow all',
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
          description: 'Which variants to generate - try thumb, large, or square',
        }),
    })
    .openapi('GenerateVariantsRequest'),

  // Saved custom variant
  savedCustomVariant: z
    .object({
      name: z
        .string()
        .min(1, 'Variant name is required')
        .max(MAX_VARIANT_NAME_LENGTH, `Name must be ${MAX_VARIANT_NAME_LENGTH} characters or less`)
        .regex(
          /^[a-zA-Z0-9\s\-_]+$/,
          'Name can only contain letters, numbers, spaces, hyphens, and underscores'
        )
        .transform((val) => sanitizeText(val.trim(), MAX_VARIANT_NAME_LENGTH)),
      params: z.record(
        z.string(),
        z.union([z.string(), z.number(), z.record(z.string(), z.number())])
      ),
    })
    .refine((data) => Object.keys(data.params).length > 0, {
      message: 'At least one transform parameter is required',
    }),

  // Image replacement
  replaceImage: z
    .object({
      content_type: z
        .string()
        .optional()
        .transform((val) => (val ? validateContentType(val) : undefined))
        .openapi({
          example: 'image/jpeg',
          description: "MIME type of the new file - we'll detect it if you don't provide it",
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
          description: `New file size in bytes - max ${MAX_FILE_SIZE / 1024 / 1024}MB`,
        }),
      width: z.number().int().positive().optional().openapi({
        example: 1920,
        description: 'Width in pixels of the new file',
      }),
      height: z.number().int().positive().optional().openapi({
        example: 1080,
        description: 'Height in pixels of the new file',
      }),
      // Optional metadata updates
      tags: z
        .array(z.string())
        .optional()
        .openapi({
          example: ['nature', 'sunset', 'beach'],
          description: 'Update tags when replacing',
        }),
      alt: z
        .string()
        .max(MAX_ALT_TEXT_LENGTH)
        .optional()
        .transform((val) => (val ? sanitizeText(val, MAX_ALT_TEXT_LENGTH) : undefined))
        .openapi({
          example: 'A stunning sunset over the Pacific Ocean',
          description: 'Update alt text when replacing',
        }),
      nsfw: z.boolean().optional().openapi({
        example: false,
        description: 'Update NSFW flag when replacing',
      }),
      license: licenseSchema.openapi({
        example: 'cc-by',
        description: 'Update license when replacing',
      }),
      visibility: z.enum(['public', 'private', 'unlisted']).optional().openapi({
        example: 'public',
        description: 'Update visibility when replacing',
      }),
      expiration: expirationSchema.openapi({
        example: '1month',
        description: 'Update expiration when replacing, counted from now',
      }),
    })
    .openapi('ReplaceImageRequest'),
};
