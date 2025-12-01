/**
 * PixelFlare CDN - Status API Route Schemas
 *
 * OpenAPI route definitions for system status endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';

// ====================================================================================
// Response Schemas
// ====================================================================================

const DependencyStatusSchema = z
  .object({
    ok: z.boolean().openapi({
      example: true,
      description: 'Whether the dependency is operational',
    }),
    latency_ms: z.number().optional().openapi({
      example: 4,
      description: 'Response latency in milliseconds (if measured)',
    }),
    error: z.string().optional().openapi({
      example: 'Connection timeout',
      description: 'Error message if dependency check failed',
    }),
  })
  .openapi('DependencyStatus');

const ScheduledJobInfoSchema = z
  .object({
    name: z.string().openapi({
      example: 'cleanup',
      description: 'Job identifier',
    }),
    enabled: z.boolean().openapi({
      example: true,
      description: 'Whether the job is currently enabled',
    }),
    schedule: z.string().openapi({
      example: '0 1 * * *',
      description: 'Cron expression for job schedule',
    }),
    description: z.string().openapi({
      example: 'Soft delete cleanup and retention enforcement',
      description: 'Human-readable job description',
    }),
  })
  .openapi('ScheduledJobInfo');

const BindingInfoSchema = z
  .object({
    database: z.string().optional().openapi({
      example: 'pixflare-db-production',
      description: 'D1 database name',
    }),
    storage_bucket: z.string().optional().openapi({
      example: 'pixflare-production-images',
      description: 'R2 bucket name',
    }),
    cache_namespace: z.string().optional().openapi({
      example: 'pixflare-cache',
      description: 'KV namespace ID (dev only)',
    }),
    variant_queue: z.string().optional().openapi({
      example: 'pixflare-variant-queue',
      description: 'Variant generation queue name',
    }),
    backup_queue: z.string().optional().openapi({
      example: 'pixflare-backup-queue',
      description: 'Backup synchronization queue name',
    }),
    analytics: z.string().optional().openapi({
      example: 'pixflare-analytics',
      description: 'Analytics Engine dataset name',
    }),
    vectorize_index: z.string().optional().openapi({
      example: 'pixflare-embeddings-v1-512',
      description: 'Vectorize index name',
    }),
  })
  .openapi('BindingInfo');

export const StatusResponseSchema = z
  .object({
    status: z.enum(['ok', 'degraded', 'error']).openapi({
      example: 'ok',
      description:
        'Overall system status: ok (all dependencies healthy), degraded (optional dependencies down), error (critical dependencies down)',
    }),
    timestamp: z.string().openapi({
      example: '2025-12-01T14:30:00.123Z',
      description: 'ISO 8601 timestamp of status check',
    }),
    app: z
      .object({
        name: z.string().openapi({
          example: 'Pixelflare API',
          description: 'Application name',
        }),
        version: z.string().openapi({
          example: '0.1.0',
          description: 'Application version (semantic version)',
        }),
        environment: z.string().openapi({
          example: 'production',
          description: 'Deployment environment (production, development, staging)',
        }),
      })
      .openapi({
        description: 'Application metadata',
      }),
    features: z
      .object({
        ai_classification: z.boolean().openapi({
          example: true,
          description: 'AI-powered image classification available',
        }),
        nsfw_detection: z.boolean().openapi({
          example: true,
          description: 'NSFW content detection available',
        }),
        vectorize_search: z.boolean().openapi({
          example: true,
          description: 'Semantic image search available',
        }),
        realtime_analytics: z.boolean().openapi({
          example: true,
          description: 'Real-time analytics collection enabled',
        }),
        batch_analytics: z.boolean().openapi({
          example: false,
          description: 'Batch analytics aggregation enabled',
        }),
        audit_logs: z.boolean().openapi({
          example: true,
          description: 'Audit log recording enabled',
        }),
        usage_limits: z.boolean().openapi({
          example: true,
          description: 'Per-user usage quotas enabled',
        }),
        backup: z.boolean().openapi({
          example: true,
          description: 'S3 backup synchronization available',
        }),
        cloudflare_access: z.boolean().openapi({
          example: true,
          description: 'Cloudflare Access authentication enabled',
        }),
        turnstile_captcha: z.boolean().openapi({
          example: true,
          description: 'Turnstile captcha protection enabled',
        }),
      })
      .openapi({
        description: 'Available features and capabilities',
      }),
    dependencies: z
      .object({
        database: DependencyStatusSchema,
        storage: DependencyStatusSchema,
        cache: DependencyStatusSchema,
        analytics: DependencyStatusSchema.optional(),
        ai: DependencyStatusSchema.optional(),
        vectorize: DependencyStatusSchema.optional(),
        queues: DependencyStatusSchema.optional(),
        turnstile: DependencyStatusSchema.optional(),
      })
      .openapi({
        description: 'Health status of external dependencies',
      }),
  })
  .openapi('StatusResponse');

export const DetailedStatusResponseSchema = StatusResponseSchema.extend({
  system: z
    .object({
      migration_version: z.string().openapi({
        example: '014_user_plan_tier',
        description: 'Latest applied database migration',
      }),
      resource_counts: z
        .object({
          images: z.number().openapi({
            example: 12456,
            description: 'Total non-deleted images',
          }),
          albums: z.number().openapi({
            example: 234,
            description: 'Total albums',
          }),
          users: z.number().openapi({
            example: 42,
            description: 'Total registered users',
          }),
        })
        .openapi({
          description: 'Database resource counts',
        }),
      scheduled_jobs: z.array(ScheduledJobInfoSchema).openapi({
        description: 'Configured scheduled jobs (cron tasks)',
      }),
      bindings: BindingInfoSchema,
    })
    .openapi({
      description: 'Detailed system information (authenticated only)',
    }),
  request: z
    .object({
      colo: z.string().openapi({
        example: 'LHR',
        description: 'Cloudflare data center code',
      }),
      country: z.string().openapi({
        example: 'GB',
        description: 'Request origin country code',
      }),
      request_id: z.string().openapi({
        example: 'pf_abc123',
        description: 'Unique request identifier',
      }),
    })
    .openapi({
      description: 'Request metadata',
    }),
}).openapi('DetailedStatusResponse');

// ====================================================================================
// GET /v1/status - Public system status
// ====================================================================================

export const getStatusRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Status'],
  summary: 'Get system status',
  description:
    'Returns public system status including dependency health, feature availability, and app version. No authentication required. Use this endpoint for monitoring and health checks.',
  security: [],
  responses: {
    200: {
      description: 'System status retrieved successfully',
      content: {
        'application/json': {
          schema: StatusResponseSchema,
        },
      },
    },
  },
});

// ====================================================================================
// GET /v1/status/detailed - Detailed status (authenticated)
// ====================================================================================

export const getDetailedStatusRoute = createRoute({
  method: 'get',
  path: '/detailed',
  tags: ['Status'],
  summary: 'Get detailed system status',
  description:
    'Returns detailed system status including migration version, resource counts, scheduled jobs, and binding information. Requires authentication. In production, sensitive details are redacted. In development, full binding IDs are shown.',
  security: [{ Bearer: ['read'] }],
  responses: {
    200: {
      description: 'Detailed status retrieved successfully',
      content: {
        'application/json': {
          schema: DetailedStatusResponseSchema,
        },
      },
    },
    401: {
      description: 'Unauthorized - authentication required',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
          }),
        },
      },
    },
  },
});
