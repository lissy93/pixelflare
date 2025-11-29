/**
 * Analytics API Routes
 *
 * GET /v1/analytics/usage?days=30 - Get user's overall usage stats
 * GET /v1/analytics/images/:id?days=30 - Get per-image consumption stats
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- Analytics data is dynamically typed from GraphQL */

import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';
import { PAGINATION, ANALYTICS_MAX_DAYS, ANALYTICS_DEFAULT_DAYS } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { ErrorResponseSchema, UsageStatsResourceSchema, ImageStatsResourceSchema } from '@/lib/openapi-schemas';
import { authMiddleware, type AuthContext } from '@/middleware/auth';
import { getUserUsageStats, getImageStats, getImageFlows } from '@/services/analytics';

export const analyticsRouter = new OpenAPIHono<{ Bindings: Env; Variables: { auth: AuthContext } }>();

// All analytics routes require authentication
analyticsRouter.use('*', authMiddleware);

/**
 * GET /v1/analytics/usage - Get user's overall usage statistics
 */
const getUserUsageRoute = createRoute({
  method: 'get',
  path: '/usage',
  tags: ['Analytics'],
  summary: 'Get user usage statistics',
  description:
    'Returns overall usage statistics for the authenticated user including storage, bandwidth, and request counts. Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  request: {
    query: z.object({
      days: z
        .string()
        .optional()
        .openapi({
          example: String(ANALYTICS_DEFAULT_DAYS),
          description: `Number of days to include in statistics (default: ${ANALYTICS_DEFAULT_DAYS}, max: ${ANALYTICS_MAX_DAYS})`,
        }),
      offset: z
        .string()
        .optional()
        .openapi({
          example: '0',
          description: 'Number of days to offset the period (default: 0). Use offset=30 for previous 30-day period.',
        }),
    }),
  },
  responses: {
    200: {
      description: 'Usage statistics retrieved successfully',
      content: {
        'application/json': {
          schema: UsageStatsResourceSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

analyticsRouter.openapi(getUserUsageRoute, async (c) => {
  const auth = c.get('auth');
  const daysParam = c.req.query('days');
  const offsetParam = c.req.query('offset');
  const days = daysParam ? Math.min(Math.max(parseInt(daysParam, 10), 1), ANALYTICS_MAX_DAYS) : ANALYTICS_DEFAULT_DAYS;
  const offset = offsetParam ? Math.max(parseInt(offsetParam, 10), 0) : 0;

  const drizzleDb = getDb(c.env.DB);
  const stats = await getUserUsageStats(c.env, drizzleDb, c.env.DB, auth.owner, days, offset);

  return c.json(stats, 200);
});

/**
 * GET /v1/analytics/images/:id - Get per-image consumption statistics
 */
const getImageStatsRoute = createRoute({
  method: 'get',
  path: '/images/{id}',
  tags: ['Analytics'],
  summary: 'Get image analytics',
  description:
    'Returns detailed consumption statistics for one or more images. Supports comma-separated IDs for batch requests (e.g., /analytics/images/:id1,:id2,:id3). Returns single object for one ID, array for multiple IDs. Returns 401 if unauthorized, 403 if not owned by user, or 404 if image not found (single ID only).',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID or comma-separated IDs (e.g., id1,id2,id3)',
      }),
    }),
    query: z.object({
      days: z
        .string()
        .optional()
        .openapi({
          example: String(ANALYTICS_DEFAULT_DAYS),
          description: `Number of days to include in statistics (default: ${ANALYTICS_DEFAULT_DAYS}, max: ${ANALYTICS_MAX_DAYS})`,
        }),
      offset: z
        .string()
        .optional()
        .openapi({
          example: '0',
          description: 'Number of days to offset the period (default: 0)',
        }),
    }),
  },
  responses: {
    200: {
      description: 'Image statistics retrieved successfully',
      content: {
        'application/json': {
          schema: z.union([ImageStatsResourceSchema, z.array(ImageStatsResourceSchema)]),
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    403: {
      description: 'Forbidden - image not owned by user',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
    404: {
      description: 'Image not found',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

analyticsRouter.openapi(getImageStatsRoute, async (c) => {
  const auth = c.get('auth');
  const imageIds = c.req.param('id');
  const daysParam = c.req.query('days');
  const offsetParam = c.req.query('offset');
  const days = daysParam ? Math.min(Math.max(parseInt(daysParam, 10), 1), ANALYTICS_MAX_DAYS) : ANALYTICS_DEFAULT_DAYS;
  const offset = offsetParam ? Math.max(parseInt(offsetParam, 10), 0) : 0;

  const drizzleDb = getDb(c.env.DB);

  // Check if comma-separated IDs (batch request)
  if (imageIds.includes(',')) {
    const ids = imageIds.split(',').map((id) => id.trim()).filter((id) => id.length > 0);

    // Verify all images belong to authenticated user
    const placeholders = ids.map(() => '?').join(',');
    const query = `SELECT id, owner FROM images WHERE id IN (${placeholders})`;
    const results: any = await c.env.DB.prepare(query).bind(...ids).all();

    // Filter to only user's images
    const ownedImageIds = results.results.filter((r: any) => r.owner === auth.owner).map((r: any) => r.id);

    // Fetch stats for all owned images in parallel
    const statsPromises = ownedImageIds.map((imageId: string) =>
      getImageStats(c.env, drizzleDb, c.env.DB, imageId, days, offset)
    );

    const stats = await Promise.all(statsPromises);
    return c.json(stats, 200);
  }

  // Single image request
  const imageId = imageIds;

  // Verify image belongs to authenticated user
  const result: any = await c.env.DB.prepare('SELECT owner FROM images WHERE id = ?').bind(imageId).first();

  if (!result) {
    return c.json({ code: 'NOT_FOUND', message: 'Image not found' }, 404);
  }

  if (result.owner !== auth.owner) {
    return c.json({ code: 'FORBIDDEN', message: 'Access denied' }, 403);
  }

  const stats = await getImageStats(c.env, drizzleDb, c.env.DB, imageId, days, offset);

  return c.json(stats, 200);
});

/**
 * GET /v1/analytics/flows - Get image request flows for Sankey diagram
 */
const getImageFlowsRoute = createRoute({
  method: 'get',
  path: '/flows',
  tags: ['Analytics'],
  summary: 'Get image request flows',
  description:
    'Returns image request flows data for Sankey diagram visualization, showing top images by request count with album and variant breakdown. Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  request: {
    query: z.object({
      days: z
        .string()
        .optional()
        .openapi({
          example: String(ANALYTICS_DEFAULT_DAYS),
          description: `Number of days to include in statistics (default: ${ANALYTICS_DEFAULT_DAYS}, max: ${ANALYTICS_MAX_DAYS})`,
        }),
      offset: z
        .string()
        .optional()
        .openapi({
          example: '0',
          description: 'Number of days to offset the period (default: 0)',
        }),
      limit: z
        .string()
        .optional()
        .openapi({
          example: String(PAGINATION.DEFAULT_LIMIT),
          description: `Maximum number of flow records to return (default: ${PAGINATION.DEFAULT_LIMIT}, max: ${PAGINATION.MAX_LIMIT})`,
        }),
    }),
  },
  responses: {
    200: {
      description: 'Image flows retrieved successfully',
      content: {
        'application/json': {
          schema: z.array(
            z.object({
              owner: z.string(),
              album_slug: z.string(),
              filename: z.string(),
              image_id: z.string(),
              variant: z.string(),
              requests: z.number(),
            })
          ),
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: ErrorResponseSchema,
        },
      },
    },
  },
});

analyticsRouter.openapi(getImageFlowsRoute, async (c) => {
  const auth = c.get('auth');
  const daysParam = c.req.query('days');
  const offsetParam = c.req.query('offset');
  const limitParam = c.req.query('limit');
  const days = daysParam ? Math.min(Math.max(parseInt(daysParam, 10), 1), ANALYTICS_MAX_DAYS) : ANALYTICS_DEFAULT_DAYS;
  const offset = offsetParam ? Math.max(parseInt(offsetParam, 10), 0) : 0;
  const limit = limitParam ? Math.min(Math.max(parseInt(limitParam, 10), 1), PAGINATION.MAX_LIMIT) : PAGINATION.DEFAULT_LIMIT;

  const flows = await getImageFlows(c.env, c.env.DB, auth.owner, days, offset, limit);

  return c.json(flows, 200);
});
