/**
 * Pixelflare CDN - Audit Logs API Router
 *
 * Audit log query endpoints with OpenAPI documentation
 */

import type { ListAuditLogsParams } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import {
  listAuditLogsRoute,
  getAuditLogStatsRoute,
  getAuditLogTimelineRoute,
  exportAuditLogsRoute,
  getAuditLogStatusRoute,
} from '@/schemas/audit-logs';
import { exportAuditLogsToCsv } from '@/services/audit-logs/export';
import {
  listAuditLogs,
  getAuditLogStats,
  getAuditLogTimeline,
} from '@/services/audit-logs/queries';

export const auditLogsRouter = createRouter();

// Apply scope requirements based on HTTP method
auditLogsRouter.use('*', requireScopesByMethod());

/**
 * GET /audit-logs - List audit logs with pagination
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
auditLogsRouter.openapi(listAuditLogsRoute, async (c) => {
  // Check if audit logging is enabled
  if (c.env.AUDIT_LOG_ENABLED === 'false') {
    return c.json(
      {
        error: 'Service Unavailable',
        message: 'Audit logging is not enabled on this instance',
      },
      503
    );
  }

  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const query = c.req.valid('query');

  const params: ListAuditLogsParams = {
    limit: query.limit,
    cursor: query.cursor,
    action: query.action,
    resource_type: query.resource_type,
    status: query.status,
    date_from: query.date_from,
    date_to: query.date_to,
  };

  const result = await listAuditLogs(db, auth.owner, params);

  return c.json(result);
});

/**
 * GET /audit-logs/stats - Get audit log statistics
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
auditLogsRouter.openapi(getAuditLogStatsRoute, async (c) => {
  // Check if audit logging is enabled
  if (c.env.AUDIT_LOG_ENABLED === 'false') {
    return c.json(
      {
        error: 'Service Unavailable',
        message: 'Audit logging is not enabled on this instance',
      },
      503
    );
  }

  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const query = c.req.valid('query');

  const stats = await getAuditLogStats(db, auth.owner, query.days);

  return c.json(stats);
});

/**
 * GET /audit-logs/timeline - Get daily activity breakdown by action
 */
// @ts-expect-error - Handler returns success, errors thrown by middleware
auditLogsRouter.openapi(getAuditLogTimelineRoute, async (c) => {
  if (c.env.AUDIT_LOG_ENABLED === 'false') {
    return c.json(
      { error: 'Service Unavailable', message: 'Audit logging is not enabled on this instance' },
      503
    );
  }

  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const query = c.req.valid('query');

  const timeline = await getAuditLogTimeline(db, auth.owner, query.days);

  return c.json(timeline);
});

/**
 * GET /audit-logs/export - Export audit logs to CSV
 */
auditLogsRouter.openapi(exportAuditLogsRoute, async (c) => {
  // Check if audit logging is enabled
  if (c.env.AUDIT_LOG_ENABLED === 'false') {
    return c.json(
      {
        error: 'Service Unavailable',
        message: 'Audit logging is not enabled on this instance',
      },
      503
    );
  }

  const auth = c.get('auth');
  const db = getDb(c.env.DB);
  const query = c.req.valid('query');

  const params: ListAuditLogsParams = {
    action: query.action,
    resource_type: query.resource_type,
    status: query.status,
    date_from: query.date_from,
    date_to: query.date_to,
  };

  const csv = await exportAuditLogsToCsv(db, auth.owner, params);

  // Generate filename with current date
  const date = new Date().toISOString().substring(0, 10); // YYYY-MM-DD
  const filename = `audit-log-${date}.csv`;

  return c.body(csv, 200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
  });
});

/**
 * GET /audit-logs/status - Check if audit logging is enabled
 */
auditLogsRouter.openapi(getAuditLogStatusRoute, (c) => {
  const enabled = c.env.AUDIT_LOG_ENABLED !== 'false';

  return c.json({ enabled });
});
