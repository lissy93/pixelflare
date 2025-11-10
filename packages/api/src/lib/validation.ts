/**
 * PixelFlare CDN - Request Validation
 *
 * Type-safe request validation using Zod schemas with security checks.
 */

import { z } from 'zod';
import type { Context } from 'hono';
import { ValidationError } from './errors';
import {
  validateFilename,
  validateSlug,
  validateContentType,
  sanitizeText,
} from './security-validation';
import {
  MAX_FILE_SIZE,
  MAX_IMAGE_TITLE_LENGTH,
  MAX_IMAGE_DESCRIPTION_LENGTH,
  MAX_ALBUM_SLUG_LENGTH,
  MAX_ALBUM_TITLE_LENGTH,
  MAX_ALBUM_DESCRIPTION_LENGTH,
  MAX_TAG_DESCRIPTION_LENGTH,
  MAX_API_KEY_EXPIRATION_DAYS,
} from '@pixflare/config';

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
      const details = error.issues.reduce((acc: Record<string, string>, err) => {
        const field = err.path.join('.');
        acc[field] = err.message;
        return acc;
      }, {} as Record<string, string>);

      throw new ValidationError('Request validation failed', { errors: details });
    }

    // If JSON parsing failed
    throw new ValidationError('Invalid JSON body');
  }
}

/**
 * Validate query parameters against a Zod schema
 */
export function validateQuery<T extends z.ZodTypeAny>(
  c: Context,
  schema: T
): z.infer<T> {
  try {
    const query = c.req.query();
    return schema.parse(query);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const details = error.issues.reduce((acc: Record<string, string>, err) => {
        const field = err.path.join('.');
        acc[field] = err.message;
        return acc;
      }, {} as Record<string, string>);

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
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
    cursor: z.string().optional(),
  }),

  // ID parameter
  id: z.object({
    id: z.string().min(1),
  }),

  // Slug parameter
  slug: z.object({
    slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'Must be lowercase letters, numbers, and hyphens'),
  }),

  // Image creation
  createImage: z.object({
    filename: z.string().min(1).max(255).transform((val) => validateFilename(val)),
    content_type: z.string().optional().transform((val) => val ? validateContentType(val) : undefined),
    size_bytes: z.number().int().positive().optional().refine(
      (val) => !val || (val > 0 && val <= MAX_FILE_SIZE),
      `File size must be between 1 byte and ${MAX_FILE_SIZE / 1024 / 1024}MB`
    ),
    album: z.string().regex(/^[a-z0-9-]+$/).optional().transform((val) => val ? validateSlug(val, MAX_ALBUM_SLUG_LENGTH) : undefined),
    title: z.string().max(MAX_IMAGE_TITLE_LENGTH).optional().transform((val) => val ? sanitizeText(val, MAX_IMAGE_TITLE_LENGTH) : undefined),
    description: z.string().optional().transform((val) => val ? sanitizeText(val, MAX_IMAGE_DESCRIPTION_LENGTH) : undefined),
    tags: z.array(z.string()).optional(),
    license: z.preprocess(
      (val) => (!val || val === 'none') ? undefined : val,
      z.enum(['public-domain', 'cc-by', 'cc-by-sa', 'cc-by-nc', 'cc-by-nc-sa', 'all-rights-reserved']).optional()
    ),
    visibility: z.enum(['public', 'private']).optional(),
    turnstile_token: z.string().optional(),
  }),

  // Image update
  updateImage: z.object({
    title: z.string().max(MAX_IMAGE_TITLE_LENGTH).optional().transform((val) => val ? sanitizeText(val, MAX_IMAGE_TITLE_LENGTH) : undefined),
    description: z.string().optional().transform((val) => val ? sanitizeText(val, MAX_IMAGE_DESCRIPTION_LENGTH) : undefined),
    album: z.string().regex(/^[a-z0-9-]+$/).optional().transform((val) => val ? validateSlug(val, MAX_ALBUM_SLUG_LENGTH) : undefined),
    tags: z.array(z.string()).optional(),
    license: z.preprocess(
      (val) => (!val || val === 'none') ? undefined : val,
      z.enum(['public-domain', 'cc-by', 'cc-by-sa', 'cc-by-nc', 'cc-by-nc-sa', 'all-rights-reserved']).optional()
    ),
    visibility: z.enum(['public', 'private']).optional(),
  }),

  // Album creation
  createAlbum: z.object({
    album: z.string().min(1).max(MAX_ALBUM_SLUG_LENGTH).regex(/^[a-z0-9-]+$/, 'Must be lowercase letters, numbers, and hyphens').transform((val) => validateSlug(val, MAX_ALBUM_SLUG_LENGTH)),
    title: z.string().min(1).max(MAX_ALBUM_TITLE_LENGTH).transform((val) => sanitizeText(val, MAX_ALBUM_TITLE_LENGTH)),
    description: z.string().max(MAX_ALBUM_DESCRIPTION_LENGTH).optional().transform((val) => val ? sanitizeText(val, MAX_ALBUM_DESCRIPTION_LENGTH) : undefined),
  }),

  // Album update
  updateAlbum: z.object({
    title: z.string().min(1).max(MAX_ALBUM_TITLE_LENGTH).optional().transform((val) => val ? sanitizeText(val, MAX_ALBUM_TITLE_LENGTH) : undefined),
    description: z.string().max(MAX_ALBUM_DESCRIPTION_LENGTH).optional().transform((val) => val ? sanitizeText(val, MAX_ALBUM_DESCRIPTION_LENGTH) : undefined),
  }),

  // Tag creation
  createTag: z.object({
    tag: z.string().min(1).max(50),
    description: z.string().max(MAX_TAG_DESCRIPTION_LENGTH).optional().transform((val) => val ? sanitizeText(val, MAX_TAG_DESCRIPTION_LENGTH) : undefined),
  }),

  // Tag update
  updateTag: z.object({
    description: z.string().max(MAX_TAG_DESCRIPTION_LENGTH).optional().transform((val) => val ? sanitizeText(val, MAX_TAG_DESCRIPTION_LENGTH) : undefined),
  }),

  // API key creation
  createApiKey: z.object({
    name: z.string().min(1).max(100).optional(),
    scopes: z.array(z.enum(['read', 'write', 'delete'])).min(1),
    expires_in_days: z.number().int().min(1).max(MAX_API_KEY_EXPIRATION_DAYS).optional(),
  }),

  // Variant generation
  generateVariants: z.object({
    variants: z.array(z.string()).min(1),
  }),
};
