/**
 * PixelFlare CDN - Tags API Router
 *
 * Tag management endpoints with OpenAPI documentation
 */

import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { TagResourceSchema } from '@/lib/openapi-schemas';
import { schemas } from '@/lib/validation';
import { validationHook } from '@/lib/validation-hook';
import type { AuthContext } from '@/middleware/auth';
import { requireScopes } from '@/middleware/auth';
import { listTags, getTag, createTag, updateTag, deleteTag } from '@/services/tags';

export const tagsRouter = new OpenAPIHono<{
  Bindings: Env;
  Variables: { auth: AuthContext };
}>({
  defaultHook: validationHook,
});

// Apply read scope requirement to GET routes
tagsRouter.use('/', requireScopes('read'));
tagsRouter.use('/:tag', requireScopes('read'));

// Apply write scope requirement to mutating routes
tagsRouter.use(async (c, next) => {
  const method = c.req.method;
  if (method === 'POST' || method === 'PATCH' || method === 'DELETE') {
    return requireScopes('write')(c, next);
  }
  await next();
});

/**
 * GET /tags - List tags
 */
const listTagsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Tags'],
  summary: 'List all tags',
  description:
    'Returns a list of all tags for the authenticated user, sorted by usage count (descending). Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      description: 'List of tags retrieved successfully',
      content: {
        'application/json': {
          schema: z.object({
            data: z.array(TagResourceSchema),
          }),
        },
      },
    },
  },
});

tagsRouter.openapi(listTagsRoute, async (c) => {
  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const tags = await listTags(db, auth.owner);

  return c.json({ data: tags });
});

/**
 * POST /tags - Create a new tag
 */
const createTagRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Tags'],
  summary: 'Create a new tag',
  description:
    'Creates a new tag for organizing images. Tag names are automatically normalized to lowercase slugs. Returns 400 for validation errors, 401 if unauthorized, or 409 if tag already exists.',
  security: [{ Bearer: ['write'] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: schemas.createTag,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Tag created successfully',
      content: {
        'application/json': {
          schema: TagResourceSchema,
        },
      },
    },
  },
});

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
const getTagRoute = createRoute({
  method: 'get',
  path: '/{tag}',
  tags: ['Tags'],
  summary: 'Get tag details',
  description:
    'Returns details about a specific tag, including usage count. Returns 401 if unauthorized or 404 if tag not found.',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      tag: z.string().openapi({
        param: {
          name: 'tag',
          in: 'path',
        },
        example: 'nature',
        description: 'Tag slug',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Tag details retrieved successfully',
      content: {
        'application/json': {
          schema: TagResourceSchema,
        },
      },
    },
  },
});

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
const updateTagRoute = createRoute({
  method: 'patch',
  path: '/{tag}',
  tags: ['Tags'],
  summary: 'Update tag details',
  description:
    "Updates a tag's description or other metadata. The tag slug cannot be changed. Returns 400 for validation errors, 401 if unauthorized, or 404 if tag not found.",
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      tag: z.string().openapi({
        param: {
          name: 'tag',
          in: 'path',
        },
        example: 'nature',
        description: 'Tag slug',
      }),
    }),
    body: {
      content: {
        'application/json': {
          schema: schemas.updateTag,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Tag updated successfully',
      content: {
        'application/json': {
          schema: TagResourceSchema,
        },
      },
    },
  },
});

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
const deleteTagRoute = createRoute({
  method: 'delete',
  path: '/{tag}',
  tags: ['Tags'],
  summary: 'Delete a tag',
  description:
    'Permanently deletes a tag. This does not delete the images associated with this tag, only the tag association. Returns 401 if unauthorized or 404 if tag not found.',
  security: [{ Bearer: ['write'] }],
  request: {
    params: z.object({
      tag: z.string().openapi({
        param: {
          name: 'tag',
          in: 'path',
        },
        example: 'nature',
        description: 'Tag slug',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Tag deleted successfully',
      content: {
        'application/json': {
          schema: z.object({
            message: z.string().openapi({
              example: 'Tag deleted successfully',
            }),
          }),
        },
      },
    },
  },
});

tagsRouter.openapi(deleteTagRoute, async (c) => {
  const auth = c.get('auth');
  const { tag: tagSlug } = c.req.valid('param');
  const db = getDb(c.env.DB);

  await deleteTag(db, auth.owner, tagSlug);

  return c.json({ message: 'Tag deleted successfully' });
});
