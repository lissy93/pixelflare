/**
 * Analytics API Routes
 *
 * GET /v1/analytics/usage?days=30 - Get user's overall usage stats
 * GET /v1/analytics/images/:id?days=30 - Get per-image consumption stats
 */

import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';
import type { Env } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { getUserUsageStats, getImageStats } from '@/services/analytics';
import { authMiddleware, type AuthContext } from '@/middleware/auth';
import { ErrorResponseSchema, UsageStatsResourceSchema, ImageStatsResourceSchema } from '@/lib/openapi-schemas';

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
          example: '30',
          description: 'Number of days to include in statistics (default: 30, max: 90)',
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
  const days = daysParam ? Math.min(Math.max(parseInt(daysParam, 10), 1), 90) : 30;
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
    'Returns detailed consumption statistics for a specific image including bandwidth, requests by variant, and geographic distribution. Returns 401 if unauthorized, 403 if not owned by user, or 404 if image not found.',
  security: [{ Bearer: ['read'] }],
  request: {
    params: z.object({
      id: z.string().openapi({
        example: 'img_abc123',
        description: 'Image ID',
      }),
    }),
    query: z.object({
      days: z
        .string()
        .optional()
        .openapi({
          example: '30',
          description: 'Number of days to include in statistics (default: 30, max: 90)',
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
          schema: ImageStatsResourceSchema,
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
  const imageId = c.req.param('id');
  const daysParam = c.req.query('days');
  const offsetParam = c.req.query('offset');
  const days = daysParam ? Math.min(Math.max(parseInt(daysParam, 10), 1), 90) : 30;
  const offset = offsetParam ? Math.max(parseInt(offsetParam, 10), 0) : 0;

  const drizzleDb = getDb(c.env.DB);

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
