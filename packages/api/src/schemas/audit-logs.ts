/**
 * Pixelflare CDN - Audit Logs Route Schemas
 *
 * OpenAPI route definitions for audit log endpoints
 */

import { createRoute, z } from '@hono/zod-openapi';
import { PAGINATION } from '@pixflare/config';
import { ErrorResponses } from './resources';

// Audit log resource schema
const AuditLogResourceSchema = z.object({
  id: z.string().openapi({
    example: 'log_abc123',
    description: 'Unique audit log identifier',
  }),
  owner: z.string().openapi({
    example: 'user@example.com',
    description: 'Owner email address',
  }),
  action: z.string().openapi({
    example: 'image.create',
    description: 'Action performed',
  }),
  resource_type: z.string().openapi({
    example: 'image',
    description: 'Type of resource affected',
  }),
  resource_id: z.string().nullable().openapi({
    example: 'img_abc123',
    description: 'ID of the affected resource',
  }),
  status: z.enum(['success', 'failed']).openapi({
    example: 'success',
    description: 'Status of the action',
  }),
  ip_address: z.string().nullable().openapi({
    example: '192.168.1.1',
    description: 'IP address of the request',
  }),
  user_agent: z.string().nullable().openapi({
    example: 'Mozilla/5.0...',
    description: 'User agent string',
  }),
  metadata: z
    .record(z.string(), z.unknown())
    .nullable()
    .openapi({
      example: { filename: 'image.jpg', size: 1024 },
      description: 'Additional action metadata',
    }),
  created_at: z.string().openapi({
    example: '2025-11-10T22:00:00.000Z',
    description: 'Timestamp of the action',
  }),
});

// Paginated audit logs response
const PaginatedAuditLogsSchema = z.object({
  data: z.array(AuditLogResourceSchema).openapi({
    description: 'Array of audit log entries',
  }),
  next_cursor: z.string().nullable().openapi({
    example: 'log_xyz789',
    description: 'Cursor for next page (null if no more pages)',
  }),
});

// Audit log stats schema
const AuditLogStatsSchema = z.object({
  total_logs: z.number().openapi({
    example: 1543,
    description: 'Total number of audit logs',
  }),
  by_action: z.record(z.string(), z.number()).openapi({
    example: { 'image.create': 450, 'image.delete': 32 },
    description: 'Count of logs by action type',
  }),
  by_status: z.record(z.string(), z.number()).openapi({
    example: { success: 1502, failure: 41 },
    description: 'Count of logs by status',
  }),
  by_date: z
    .array(
      z.object({
        date: z.string().openapi({ example: '2025-11-22', description: 'Date (YYYY-MM-DD)' }),
        count: z.number().openapi({ example: 52, description: 'Number of logs on this date' }),
      })
    )
    .openapi({
      description: 'Daily log count breakdown',
    }),
});

// Audit status response
const AuditStatusSchema = z.object({
  enabled: z.boolean().openapi({
    example: true,
    description: 'Whether audit logging is enabled on this instance',
  }),
});

// ====================================================================================
// GET /v1/audit-logs - List audit logs
// ====================================================================================

export const listAuditLogsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Audit Logs'],
  summary: 'List audit logs',
  description:
    'Returns a paginated list of audit log entries with optional filtering by action, resource type, status, and date range. Returns 503 if audit logging is disabled.',
  security: [{ Bearer: ['read'] }],
  request: {
    query: z.object({
      limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(PAGINATION.MAX_LIMIT)
        .optional()
        .default(PAGINATION.DEFAULT_LIMIT)
        .openapi({
          example: PAGINATION.DEFAULT_LIMIT,
          description: `Number of logs to return (max ${PAGINATION.MAX_LIMIT})`,
        }),
      cursor: z.string().optional().openapi({
        example: 'log_xyz789',
        description: 'Pagination cursor from previous response',
      }),
      action: z.string().optional().openapi({
        example: 'image.create',
        description: 'Filter by action type',
      }),
      resource_type: z.string().optional().openapi({
        example: 'image',
        description: 'Filter by resource type',
      }),
      status: z.enum(['success', 'failed']).optional().openapi({
        example: 'success',
        description: 'Filter by status',
      }),
      date_from: z.string().optional().openapi({
        example: '2025-01-01',
        description: 'Filter logs from this date (YYYY-MM-DD)',
      }),
      date_to: z.string().optional().openapi({
        example: '2025-12-31',
        description: 'Filter logs up to this date (YYYY-MM-DD)',
      }),
    }),
  },
  responses: {
    200: {
      description: 'List of audit logs retrieved successfully',
      content: {
        'application/json': {
          schema: PaginatedAuditLogsSchema,
        },
      },
    },
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
    503: ErrorResponses[503],
  },
});

// ====================================================================================
// GET /v1/audit-logs/stats - Get audit log statistics
// ====================================================================================

export const getAuditLogStatsRoute = createRoute({
  method: 'get',
  path: '/stats',
  tags: ['Audit Logs'],
  summary: 'Get audit log statistics',
  description:
    'Returns aggregated statistics about audit logs for the authenticated user. Returns 503 if audit logging is disabled.',
  security: [{ Bearer: ['read'] }],
  request: {
    query: z.object({
      days: z.coerce.number().int().min(1).max(365).optional().default(30).openapi({
        example: 30,
        description: 'Number of days to include in statistics (1-365)',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Audit log statistics retrieved successfully',
      content: {
        'application/json': {
          schema: AuditLogStatsSchema,
        },
      },
    },
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
    503: ErrorResponses[503],
  },
});

// ====================================================================================
// GET /v1/audit-logs/export - Export audit logs to CSV
// ====================================================================================

export const exportAuditLogsRoute = createRoute({
  method: 'get',
  path: '/export',
  tags: ['Audit Logs'],
  summary: 'Export audit logs to CSV',
  description:
    'Exports audit logs matching the specified filters as a CSV file. Returns 503 if audit logging is disabled.',
  security: [{ Bearer: ['read'] }],
  request: {
    query: z.object({
      action: z.string().optional().openapi({
        example: 'image.create',
        description: 'Filter by action type',
      }),
      resource_type: z.string().optional().openapi({
        example: 'image',
        description: 'Filter by resource type',
      }),
      status: z.enum(['success', 'failed']).optional().openapi({
        example: 'success',
        description: 'Filter by status',
      }),
      date_from: z.string().optional().openapi({
        example: '2025-01-01',
        description: 'Filter logs from this date (YYYY-MM-DD)',
      }),
      date_to: z.string().optional().openapi({
        example: '2025-12-31',
        description: 'Filter logs up to this date (YYYY-MM-DD)',
      }),
    }),
  },
  responses: {
    200: {
      description: 'CSV file generated successfully',
      content: {
        'text/csv': {
          schema: z.string().openapi({
            description: 'CSV file content',
          }),
        },
      },
      headers: z.object({
        'Content-Disposition': z.string().openapi({
          description: 'Attachment filename',
          example: 'attachment; filename="audit-log-2025-12-05.csv"',
        }),
      }),
    },
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
    503: ErrorResponses[503],
  },
});

// ====================================================================================
// GET /v1/audit-logs/timeline - Get daily activity breakdown by action
// ====================================================================================

const AuditLogTimelineEntrySchema = z.object({
  date: z.string().openapi({ example: '2025-11-22', description: 'Date (YYYY-MM-DD)' }),
  action: z.string().openapi({ example: 'create', description: 'Action type' }),
  count: z.number().openapi({ example: 12, description: 'Number of actions on this date' }),
});

export const getAuditLogTimelineRoute = createRoute({
  method: 'get',
  path: '/timeline',
  tags: ['Audit Logs'],
  summary: 'Get audit log activity timeline',
  description:
    'Returns daily action counts grouped by action type for charting activity over time. Returns 503 if audit logging is disabled.',
  security: [{ Bearer: ['read'] }],
  request: {
    query: z.object({
      days: z.coerce.number().int().min(1).max(365).optional().default(30).openapi({
        example: 30,
        description: 'Number of days to include (1-365)',
      }),
    }),
  },
  responses: {
    200: {
      description: 'Audit log timeline retrieved successfully',
      content: {
        'application/json': {
          schema: z.array(AuditLogTimelineEntrySchema),
        },
      },
    },
    401: ErrorResponses[401],
    429: ErrorResponses[429],
    500: ErrorResponses[500],
    503: ErrorResponses[503],
  },
});

// ====================================================================================
// GET /v1/audit-logs/status - Check audit logging status
// ====================================================================================

export const getAuditLogStatusRoute = createRoute({
  method: 'get',
  path: '/status',
  tags: ['Audit Logs'],
  summary: 'Check audit logging status',
  description:
    'Returns whether audit logging is enabled on this instance. No authentication required.',
  security: [],
  responses: {
    200: {
      description: 'Audit logging status retrieved successfully',
      content: {
        'application/json': {
          schema: AuditStatusSchema,
        },
      },
    },
  },
});
