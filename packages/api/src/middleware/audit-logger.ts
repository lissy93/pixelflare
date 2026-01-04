/**
 * Audit Logger Middleware
 * Captures and logs mutations (POST/PUT/PATCH/DELETE) to audit log
 *
 * IMPORTANT: This middleware is designed to be non-blocking and fail gracefully.
 * Audit logging failures should NEVER break the main application flow.
 */

import { createMiddleware } from 'hono/factory';
import type { AuditAction, AuditResourceType, AuditStatus } from '@pixflare/config';
import type { Env, AuditLogMetadata } from '@pixflare/shared/types';
import type { AuthContext } from './auth';
import { getDb } from '@/lib/db';
import type { Logger } from '@/lib/logger';
import { logAuditEntry } from '@/services/audit-logs/create';

/**
 * Map HTTP method to audit action
 */
function getAuditAction(method: string, path: string): AuditAction | null {
  if (method === 'POST') {
    if (path.includes('/restore')) return 'restore';
    if (path.includes('/replace')) return 'update'; // Replace is a special type of update
    return 'create';
  }
  if (method === 'PUT' || method === 'PATCH') return 'update';
  if (method === 'DELETE') return 'delete';
  return null;
}

/**
 * Extract resource type from request path
 */
function getResourceType(path: string): AuditResourceType | null {
  if (path.includes('/images')) return 'image';
  if (path.includes('/albums')) return 'album';
  if (path.includes('/tags')) return 'tag';
  if (path.includes('/keys')) return 'api_key';
  if (path.includes('/backup')) return 'backup_config';
  if (path.includes('/favourite')) return 'favourite';
  if (path.includes('/users') || path.includes('/account')) return 'user';
  return null;
}

/**
 * Extract resource ID from path or response
 */
function getResourceId(path: string, responseBody?: Record<string, unknown>): string | null {
  // Try to extract from path (e.g., /v1/images/:id)
  const segments = path.split('/').filter(Boolean);

  // Look for UUID-like segments or specific resource identifiers
  for (const segment of segments) {
    // Skip known path prefixes
    if (
      ['v1', 'api', 'images', 'albums', 'tags', 'keys', 'backup', 'favourite'].includes(segment)
    ) {
      continue;
    }
    // If it looks like an ID (not a known action word), use it
    if (segment && !['restore', 'permanent', 'test', 'sync', 'config'].includes(segment)) {
      return decodeURIComponent(segment);
    }
  }

  // Try to extract from response body
  if (responseBody?.id && typeof responseBody.id === 'string') return responseBody.id;
  if (
    responseBody?.data &&
    typeof responseBody.data === 'object' &&
    responseBody.data !== null &&
    'id' in responseBody.data &&
    typeof responseBody.data.id === 'string'
  ) {
    return responseBody.data.id;
  }

  return null;
}

/**
 * Extract affected count from response (for bulk operations)
 */
function getAffectedCount(responseBody?: Record<string, unknown>): number {
  if (responseBody?.affected_count && typeof responseBody.affected_count === 'number')
    return responseBody.affected_count;
  if (responseBody?.deleted_count && typeof responseBody.deleted_count === 'number')
    return responseBody.deleted_count;
  if (
    responseBody?.data &&
    Array.isArray(responseBody.data) &&
    typeof responseBody.data.length === 'number'
  )
    return responseBody.data.length;
  return 1;
}

/**
 * Audit logger middleware
 * Logs all mutation operations to the audit log
 */
export const auditLoggerMiddleware = createMiddleware<{
  Bindings: Env;
  Variables: { logger: Logger; auth?: AuthContext };
}>(async (c, next) => {
  const method = c.req.method;
  const path = c.req.path;

  // Skip if audit logging is disabled
  const auditEnabled = c.env.AUDIT_LOG_ENABLED !== 'false';
  if (!auditEnabled) {
    return await next();
  }

  // Skip GET requests and non-API routes
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return await next();
  }

  // Skip non-mutation endpoints
  if (!path.startsWith('/v1/')) {
    return await next();
  }

  // Get audit action from method
  const action = getAuditAction(method, path);
  if (!action) {
    return await next();
  }

  // Get resource type from path
  const resourceType = getResourceType(path);
  if (!resourceType) {
    return await next();
  }

  // Get user context
  const auth = c.get('auth');
  if (!auth?.owner) {
    // No authenticated user, skip audit logging
    return await next();
  }

  const owner = auth.owner;
  const logger = c.get('logger');

  // Capture request body for detecting changed fields
  let requestBody: Record<string, unknown> | null = null;
  try {
    // Clone request to read body without consuming it
    const clonedReq = c.req.raw.clone();
    const contentType = clonedReq.headers.get('content-type');
    if (contentType?.includes('application/json')) {
      requestBody = await clonedReq.json();
    }
  } catch {
    // Ignore errors reading request body
  }

  // Execute the actual route handler
  let status: AuditStatus = 'success';
  let responseBody: Record<string, unknown> | null = null;
  let errorMessage: string | undefined;

  try {
    await next();

    // Try to parse response body
    try {
      const clonedRes = c.res.clone();
      const contentType = clonedRes.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        responseBody = await clonedRes.json();
      }
    } catch {
      // Ignore errors reading response body
    }

    // Check for error status codes
    if (c.res.status >= 400) {
      status = 'failed';
      errorMessage =
        (responseBody?.error &&
        typeof responseBody.error === 'object' &&
        responseBody.error !== null &&
        'message' in responseBody.error &&
        typeof responseBody.error.message === 'string'
          ? responseBody.error.message
          : null) || `HTTP ${c.res.status}`;
    }
  } catch (error) {
    status = 'failed';
    errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw error; // Re-throw to maintain error handling chain
  } finally {
    // Log audit entry asynchronously (fire-and-forget)
    // IMPORTANT: This must not block or throw errors
    const resourceId = getResourceId(path, responseBody ?? undefined);
    const affectedCount = status === 'success' ? getAffectedCount(responseBody ?? undefined) : 1;

    // Build metadata
    const metadata: AuditLogMetadata = {};

    // Detect if this is a file replacement
    if (path.includes('/replace')) {
      metadata.operation = 'replace_file';
    }

    // Extract changed fields for updates
    if (action === 'update' && requestBody) {
      const fields = Object.keys(requestBody).filter(
        (key) => !['updated_at', 'created_at'].includes(key)
      );
      if (fields.length > 0) {
        metadata.fields = fields;
      }

      // Detect specific operations
      if (requestBody.album && typeof requestBody.album === 'string') {
        metadata.operation = 'move_album';
      }
    }

    // Add error message for failures
    if (status === 'failed' && errorMessage) {
      metadata.error = errorMessage;
    }

    // Optional: Add IP address
    const ip = c.req.header('CF-Connecting-IP');
    if (ip) {
      metadata.ip = ip;
    }

    // Log the audit entry (fire-and-forget with waitUntil)
    const db = getDb(c.env.DB);

    // Use waitUntil to ensure the promise completes even after response is sent
    const auditPromise = logAuditEntry(db, {
      owner,
      action,
      resourceType,
      resourceId,
      status,
      affectedCount,
      metadata: Object.keys(metadata).length > 0 ? metadata : null,
    }).catch((error) => {
      // Never let audit logging break the main flow
      logger.warn('Failed to log audit entry', { error, action, resourceType });
    });

    // Need the workers runtime to keep this promise alive until resolves
    c.executionCtx.waitUntil(auditPromise);
  }
});
