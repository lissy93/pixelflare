/**
 * PixelFlare CDN - Tags API Router
 *
 * Tag management endpoints
 */

import { Hono } from 'hono';
import type { Env, CreateTagRequest, UpdateTagRequest } from '@pixflare/shared/types';
import type { AuthContext } from '../../middleware/auth';
import { requireScopes } from '../../middleware/auth';
import { getDb } from '../../lib/db';
import { badRequest, notFound, conflict, parseJsonBody, validateRequired, internalError } from '../../utils/responses';
import { listTags, getTag, createTag, updateTag, deleteTag } from '../../services/tags';

export const tagsRouter = new Hono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>();

/**
 * GET /tags - List tags
 */
tagsRouter.get('/', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const tags = await listTags(db, auth.owner);

    return c.json({ data: tags });
  } catch (error) {
    console.error('List tags error:', error);
    return internalError(c);
  }
});

/**
 * POST /tags - Create a new tag
 */
tagsRouter.post('/', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);

    const data = await parseJsonBody<CreateTagRequest>(c);
    if (!data) return badRequest(c, 'Invalid JSON body');

    const validation = validateRequired(data, ['tag']);
    if (!validation.valid) return badRequest(c, 'Missing required fields', { missing: validation.missing });

    // Normalize tag slug
    const tagSlug = data.tag.toLowerCase().replace(/[._]/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
    if (!tagSlug) return badRequest(c, 'Tag name must contain at least one letter or number');

    const tag = await createTag(db, auth.owner, { ...data, tag: tagSlug });

    return c.json(tag, 201);
  } catch (error: any) {
    console.error('Create tag error:', error);
    if (error.message?.includes('UNIQUE')) {
      return conflict(c, 'Tag already exists');
    }
    return internalError(c);
  }
});

/**
 * GET /tags/:tag - Get a specific tag
 */
tagsRouter.get('/:tag', requireScopes('read'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const tagSlug = c.req.param('tag');

    const tag = await getTag(db, auth.owner, tagSlug);
    if (!tag) return notFound(c, 'Tag not found');

    return c.json(tag);
  } catch (error) {
    console.error('Get tag error:', error);
    return internalError(c);
  }
});

/**
 * PATCH /tags/:tag - Update a tag
 */
tagsRouter.patch('/:tag', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const tagSlug = c.req.param('tag');

    const data = await parseJsonBody<UpdateTagRequest>(c);
    if (!data) return badRequest(c, 'Invalid JSON body');

    const tag = await updateTag(db, auth.owner, tagSlug, data);
    if (!tag) return notFound(c, 'Tag not found');

    return c.json(tag);
  } catch (error) {
    console.error('Update tag error:', error);
    return internalError(c);
  }
});

/**
 * DELETE /tags/:tag - Delete a tag
 */
tagsRouter.delete('/:tag', requireScopes('write'), async (c) => {
  try {
    const auth = c.get('auth');
    const db = getDb(c.env.DB);
    const tagSlug = c.req.param('tag');

    await deleteTag(db, auth.owner, tagSlug);

    return c.json({ message: 'Tag deleted successfully' });
  } catch (error) {
    console.error('Delete tag error:', error);
    return internalError(c);
  }
});
