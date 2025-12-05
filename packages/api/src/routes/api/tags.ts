/**
 * PixelFlare CDN - Tags API Router
 *
 * Tag management endpoints with OpenAPI documentation
 */

import { getDb } from '@/lib/db';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import {
  listTagsRoute,
  createTagRoute,
  getTagRoute,
  updateTagRoute,
  deleteTagRoute,
} from '@/schemas/tags';
import { listTags, getTag, createTag, updateTag, deleteTag } from '@/services/tags';

export const tagsRouter = createRouter();

// Apply scope requirements based on HTTP method
tagsRouter.use('*', requireScopesByMethod());

/**
 * GET /tags - List tags
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
tagsRouter.openapi(listTagsRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const tags = await listTags(db, auth.owner);

  return c.json({ data: tags });
});

/**
 * POST /tags - Create a new tag
 */
tagsRouter.openapi(createTagRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const data = c.req.valid('json');

  // Normalize tag slug
  const tagSlug = data.tag
    .toLowerCase()
    .replace(/[._]/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!tagSlug) {
    throw new ValidationError('Tag name must contain at least one letter or number');
  }

  const tag = await createTag(db, auth.owner, { ...data, tag: tagSlug });

  return c.json(tag, 201);
});

/**
 * GET /tags/:tag - Get a specific tag
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
tagsRouter.openapi(getTagRoute, async (c) => {
  const auth = c.get('auth');
  const { tag: tagSlug } = c.req.valid('param');
  const db = getDb(c.env.DB);

  const tag = await getTag(db, auth.owner, tagSlug);
  if (!tag) {
    throw new NotFoundError('Tag not found');
  }

  return c.json(tag);
});

/**
 * PATCH /tags/:tag - Update a tag
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
tagsRouter.openapi(updateTagRoute, async (c) => {
  const auth = c.get('auth');
  const { tag: tagSlug } = c.req.valid('param');
  const db = getDb(c.env.DB);
  const data = c.req.valid('json');

  const tag = await updateTag(db, auth.owner, tagSlug, data);
  if (!tag) {
    throw new NotFoundError('Tag not found');
  }

  return c.json(tag);
});

/**
 * DELETE /tags/:tag - Delete a tag
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
tagsRouter.openapi(deleteTagRoute, async (c) => {
  const auth = c.get('auth');
  const { tag: tagSlug } = c.req.valid('param');
  const db = getDb(c.env.DB);

  await deleteTag(db, auth.owner, tagSlug);

  return c.json({ message: 'Tag deleted successfully' });
});
