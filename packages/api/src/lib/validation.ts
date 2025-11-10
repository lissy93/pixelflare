/**
 * PixelFlare CDN - Request Validation
 *
 * Type-safe request validation using Zod schemas.
 */

import { z } from 'zod';
import type { Context } from 'hono';
import { ValidationError } from './errors';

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
    filename: z.string().min(1).max(255),
    content_type: z.string().optional(),
    size_bytes: z.number().int().positive().optional(),
    album: z.string().regex(/^[a-z0-9-]+$/).optional(),
    title: z.string().max(255).optional(),
    description: z.string().optional(),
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
    title: z.string().max(255).optional(),
    description: z.string().optional(),
    album: z.string().regex(/^[a-z0-9-]+$/).optional(),
    tags: z.array(z.string()).optional(),
    license: z.preprocess(
      (val) => (!val || val === 'none') ? undefined : val,
      z.enum(['public-domain', 'cc-by', 'cc-by-sa', 'cc-by-nc', 'cc-by-nc-sa', 'all-rights-reserved']).optional()
    ),
    visibility: z.enum(['public', 'private']).optional(),
  }),

  // Album creation
  createAlbum: z.object({
    album: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/, 'Must be lowercase letters, numbers, and hyphens'),
    title: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
  }),

  // Album update
  updateAlbum: z.object({
    title: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
  }),

  // Tag creation
  createTag: z.object({
    tag: z.string().min(1).max(50),
    description: z.string().max(200).optional(),
  }),

  // Tag update
  updateTag: z.object({
    description: z.string().max(200).optional(),
  }),

  // API key creation
  createApiKey: z.object({
    name: z.string().min(1).max(100).optional(),
    scopes: z.array(z.enum(['read', 'write', 'delete'])).min(1),
    expires_in_days: z.number().int().min(1).max(365).optional(),
  }),

  // Variant generation
  generateVariants: z.object({
    variants: z.array(z.string()).min(1),
  }),
};
