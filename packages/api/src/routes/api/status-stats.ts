/**
 * Global Stats API Route
 *
 * GET /v1/status/stats - Public platform-wide statistics
 */

import { createRoute } from '@hono/zod-openapi';
import { getGlobalStats } from '@/lib/stats';
import { globalStatsResponseSchema } from '@/schemas/stats';

/**
 * Route definition for GET /stats (mounted at /v1/status/stats via status router)
 */
export const getStatsRoute = createRoute({
  method: 'get',
  path: '/stats',
  tags: ['Status'],
  summary: 'Get global platform statistics',
  description:
    'Returns all-time platform statistics including total images, users, requests, and bandwidth. No authentication required. Cached for 1 hour.',
  responses: {
    200: {
      description: 'Global statistics',
      content: {
        'application/json': {
          schema: globalStatsResponseSchema,
        },
      },
    },
  },
});

/**
 * Stats route handler
 * No authentication required, cached for 1 hour
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const statsRouteHandler = async (c: any) => {
  const env = c.env;

  // Fetch stats (with KV caching)
  const stats = await getGlobalStats(env);

  return c.json(stats, 200);
};
