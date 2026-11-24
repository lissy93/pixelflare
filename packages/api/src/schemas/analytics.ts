/**
 * Pixelflare CDN - Analytics API Route Schemas
 *
 * OpenAPI route definitions for analytics endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import {
  PAGINATION,
  ANALYTICS_MAX_DAYS,
  ANALYTICS_DEFAULT_DAYS,
  ANALYTICS_REFERRER_MAX_LENGTH,
} from '@pixflare/config';
import {
  UsageStatsResourceSchema,
  ImageStatsResourceSchema,
  UsageLimitInfoSchema,
  ErrorResponses,
} from './resources';

// ====================================================================================
// GET /v1/analytics/usage - Get user usage statistics
// ====================================================================================

export const getUserUsageRoute = createRoute({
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
          description: `Number of days to include in statistics (default: ${ANALYTICS_DEFAULT_DAYS}, max: ${ANALYTICS_MAX_DAYS}, or 10000 in simple mode)`,
        }),
      offset: z.string().optional().openapi({
        example: '0',
        description:
          'Number of days to offset the period (default: 0). Use offset=30 for previous 30-day period.',
      }),
      simple: z.string().optional().openapi({
        example: 'false',
        description:
          'Simple mode returns only daily data arrays (by_day) without country, referrer, or variant breakdowns. Allows much larger time ranges for efficient calendar heatmap rendering.',
      }),
      include: z.string().optional().openapi({
        example: 'country,referrer',
        description:
          'Comma-separated list of breakdown sections to include: variant, format, country, referrer. When omitted, all breakdowns are included. When set to empty string, only base daily data is returned.',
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
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /v1/analytics/images/:id - Get per-image consumption statistics
// ====================================================================================

export const getImageStatsRoute = createRoute({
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
      offset: z.string().optional().openapi({
        example: '0',
        description: 'Number of days to offset the period (default: 0)',
      }),
      fields: z.enum(['summary', 'standard']).optional().openapi({
        example: 'standard',
        description:
          'Response detail level. "summary" returns only totals (single query, much faster for batch). "standard" returns full breakdowns (default).',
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
    401: ErrorResponses[401],
    403: ErrorResponses[403],
    404: ErrorResponses[404],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /v1/analytics/flows - Get image request flows for Sankey diagram
// ====================================================================================

export const getImageFlowsRoute = createRoute({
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
      offset: z.string().optional().openapi({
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
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /v1/analytics/referrers/timeline - Get top referrers over time
// ====================================================================================

export const getReferrerTimelineRoute = createRoute({
  method: 'get',
  path: '/referrers/timeline',
  tags: ['Analytics'],
  summary: 'Get referrer timeline',
  description:
    'Returns daily request and bandwidth counts for the top N referrer domains over the specified period, or for a single domain when host is given. Referrers are grouped by domain for cleaner visualization. Useful for tracking referrer trends. Returns 401 if unauthorized.',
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
      offset: z.string().optional().openapi({
        example: '0',
        description: 'Number of days to offset the period (default: 0)',
      }),
      top: z.string().optional().openapi({
        example: '10',
        description: 'Number of top referrer domains to include (default: 10, max: 20)',
      }),
      host: z.string().min(1).max(ANALYTICS_REFERRER_MAX_LENGTH).optional().openapi({
        example: 'example.com',
        description:
          'Only return this referrer domain, without www. Use Direct for requests with no referrer.',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Referrer timeline retrieved successfully',
      content: {
        'application/json': {
          schema: z.array(
            z.object({
              date: z.string().openapi({ example: '2026-01-15', description: 'Date (YYYY-MM-DD)' }),
              domain: z.string().openapi({
                example: 'example.com',
                description: 'Referrer domain (grouped from URLs)',
              }),
              requests: z.number().openapi({
                example: 1250,
                description: 'Request count for this domain on this date',
              }),
              bandwidth_bytes: z.number().openapi({
                example: 5242880,
                description: 'Bandwidth usage in bytes for this domain on this date',
              }),
            })
          ),
        },
      },
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /v1/analytics/countries/timeline - Get top countries over time
// ====================================================================================

export const getCountryTimelineRoute = createRoute({
  method: 'get',
  path: '/countries/timeline',
  tags: ['Analytics'],
  summary: 'Get country timeline',
  description:
    'Returns daily request and bandwidth counts for the top N countries over the specified period, or for a single country when country is given. Useful for tracking geographic traffic trends. Returns 401 if unauthorized.',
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
      offset: z.string().optional().openapi({
        example: '0',
        description: 'Number of days to offset the period (default: 0)',
      }),
      top: z.string().optional().openapi({
        example: '10',
        description: 'Number of top countries to include (default: 10, max: 20)',
      }),
      country: z
        .string()
        .regex(/^(?:[A-Z]{2}|T1)$/, 'Must be a two letter country code')
        .optional()
        .openapi({
          example: 'GB',
          description:
            'Only return this country, as an ISO 3166-1 alpha-2 code (XX for unknown, T1 for Tor)',
        }),
    }),
  },
  responses: {
    200: {
      description: 'Country timeline retrieved successfully',
      content: {
        'application/json': {
          schema: z.array(
            z.object({
              date: z.string().openapi({ example: '2026-01-15', description: 'Date (YYYY-MM-DD)' }),
              country_code: z
                .string()
                .openapi({ example: 'US', description: 'ISO 3166-1 alpha-2 country code' }),
              requests: z.number().openapi({
                example: 1250,
                description: 'Request count for this country on this date',
              }),
              bandwidth_bytes: z.number().openapi({
                example: 5242880,
                description: 'Bandwidth usage in bytes for this country on this date',
              }),
            })
          ),
        },
      },
    },
    400: ErrorResponses[400],
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});

// ====================================================================================
// GET /v1/analytics/usage-limits - Get user's usage limit information
// ====================================================================================

export const getUsageLimitsRoute = createRoute({
  method: 'get',
  path: '/usage-limits',
  tags: ['Analytics'],
  summary: 'Get usage limit information',
  description:
    'Returns current usage and limit information for the authenticated user. Shows quota status and plan tier. Returns 401 if unauthorized.',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      description: 'Usage limit information retrieved successfully',
      content: {
        'application/json': {
          schema: UsageLimitInfoSchema,
        },
      },
    },
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
  },
});
