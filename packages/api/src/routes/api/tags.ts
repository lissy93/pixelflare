/**
 * PixelFlare CDN - Tags API Router
 *
 * Tag management endpoints
 */

import { Hono } from 'hono';
import type { Env } from '@pixflare/shared/types';
import type { AuthContext } from '@/middleware/auth';
import { requireScopes } from '@/middleware/auth';
import { getDb } from '@/lib/db';
import { listTags, getTag, createTag, updateTag, deleteTag } from '@/services/tags';
import { validateBody, schemas } from '@/lib/validation';
import { NotFoundError, ValidationError } from '@/lib/errors';

export const tagsRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * GET /tags - List tags
 */
tagsRouter.get('/', requireScopes('read'), async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const tags = await listTags(db, auth.owner);

  return c.json({ data: tags });
});

/**
 * POST /tags - Create a new tag
 */
tagsRouter.post('/', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  // Validate request body
  const data = await validateBody(c, schemas.createTag);

  // Normalize tag slug
  const tagSlug = data.tag.toLowerCase().replace(/[._]/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
  if (!tagSlug) {
    throw new ValidationError('Tag name must contain at least one letter or number');
  }

  const tag = await createTag(db, auth.owner, { ...data, tag: tagSlug });

  return c.json(tag, 201);
});

/**
 * GET /tags/:tag - Get a specific tag
 */
tagsRouter.get('/:tag', requireScopes('read'), async (c) => {
  const auth = c.get('auth');
  const tagSlug = c.req.param('tag');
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
tagsRouter.patch('/:tag', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const tagSlug = c.req.param('tag');
  const db = getDb(c.env.DB);

  // Validate request body
  const data = await validateBody(c, schemas.updateTag);

  const tag = await updateTag(db, auth.owner, tagSlug, data);
  if (!tag) {
    throw new NotFoundError('Tag not found');
  }

  return c.json(tag);
});

/**
 * DELETE /tags/:tag - Delete a tag
 */
tagsRouter.delete('/:tag', requireScopes('write'), async (c) => {
  const auth = c.get('auth');
  const tagSlug = c.req.param('tag');
  const db = getDb(c.env.DB);

  await deleteTag(db, auth.owner, tagSlug);

  return c.json({ message: 'Tag deleted successfully' });
});
