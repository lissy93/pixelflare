/**
 * PixelFlare CDN - Audit Logs API Router
 *
 * Audit log query endpoints
 */

import { PAGINATION } from '@pixflare/config';
import type { ListAuditLogsParams } from '@pixflare/shared/types';
import { getDb } from '@/lib/db';
import { ValidationError } from '@/lib/errors';
import { createRouter, requireScopesByMethod } from '@/lib/router';
import { exportAuditLogsToCsv } from '@/services/audit-logs/export';
import { listAuditLogs, getAuditLogStats } from '@/services/audit-logs/queries';

export const auditLogsRouter = createRouter();

// Apply scope requirements based on HTTP method
auditLogsRouter.use('*', requireScopesByMethod());

/**
 * GET /audit-logs - List audit logs with pagination
 */
auditLogsRouter.get('/', async (c) => {
  // Check if audit logging is enabled
  if (c.env.AUDIT_LOG_ENABLED === 'false') {
    return c.json(
      {
        error: 'Service Unavailable',
        message: 'Audit logging is not enabled on this instance',
      },
      503,
    );
  }

  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  // Parse query parameters
  const limitParam = c.req.query('limit');
  const limit = limitParam ? parseInt(limitParam, 10) : PAGINATION.DEFAULT_LIMIT;

  if (limit < 1 || limit > PAGINATION.MAX_LIMIT) {
    throw new ValidationError(`Limit must be between 1 and ${PAGINATION.MAX_LIMIT}`);
  }

  const params: ListAuditLogsParams = {
    limit,
    cursor: c.req.query('cursor') || undefined,
    action: c.req.query('action') || undefined,
    resource_type: c.req.query('resource_type') || undefined,
    status: c.req.query('status') || undefined,
    date_from: c.req.query('date_from') || undefined,
    date_to: c.req.query('date_to') || undefined,
  };

  const result = await listAuditLogs(db, auth.owner, params);

  return c.json(result);
});

/**
 * GET /audit-logs/stats - Get audit log statistics
 */
auditLogsRouter.get('/stats', async (c) => {
  // Check if audit logging is enabled
  if (c.env.AUDIT_LOG_ENABLED === 'false') {
    return c.json(
      {
        error: 'Service Unavailable',
        message: 'Audit logging is not enabled on this instance',
      },
      503,
    );
  }

  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  const daysParam = c.req.query('days');
  const days = daysParam ? parseInt(daysParam, 10) : 30;

  if (days < 1 || days > 365) {
    throw new ValidationError('Days must be between 1 and 365');
  }

  const stats = await getAuditLogStats(db, auth.owner, days);

  return c.json(stats);
});

/**
 * GET /audit-logs/export - Export audit logs to CSV
 */
auditLogsRouter.get('/export', async (c) => {
  // Check if audit logging is enabled
  if (c.env.AUDIT_LOG_ENABLED === 'false') {
    return c.json(
      {
        error: 'Service Unavailable',
        message: 'Audit logging is not enabled on this instance',
      },
      503,
    );
  }

  const auth = c.get('auth');
  const db = getDb(c.env.DB);

  // Parse query parameters (same as list endpoint)
  const params: ListAuditLogsParams = {
    action: c.req.query('action') || undefined,
    resource_type: c.req.query('resource_type') || undefined,
    status: c.req.query('status') || undefined,
    date_from: c.req.query('date_from') || undefined,
    date_to: c.req.query('date_to') || undefined,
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
auditLogsRouter.get('/status', (c) => {
  const enabled = c.env.AUDIT_LOG_ENABLED !== 'false';

  return c.json({ enabled });
});
