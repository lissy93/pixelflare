/**
 * Crypto Events Audit Logging
 * Tracks encryption-related operations for security and compliance
 */

import { cryptoEvents } from '@database';
import { CRYPTO_EVENT_TYPES, type CryptoEventType } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { generateRandomId } from '../../lib/crypto.js';
import { getDb } from '../../lib/db.js';
import { logAuditEntry } from '../audit-logs/create.js';

/**
 * Log a crypto event to both crypto_events and audit_logs tables
 */
export async function logCryptoEvent(
  owner: string,
  type: CryptoEventType,
  imageId: string | null,
  detail: Record<string, unknown> | null,
  env: Env
): Promise<void> {
  const db = getDb(env.DB);

  // Log to crypto_events table for specialized queries
  await db
    .insert(cryptoEvents)
    .values({
      id: generateRandomId(16),
      owner,
      image_id: imageId,
      type,
      detail: detail ? JSON.stringify(detail) : null,
      created_at: new Date().toISOString(),
    })
    .run();

  // Also log to audit_logs table so it appears in the UI
  const auditParams = mapCryptoEventToAudit(type, imageId, detail);
  if (auditParams) {
    await logAuditEntry(db, {
      owner,
      ...auditParams,
    });
  }
}

/**
 * Map crypto event type to audit log parameters
 */
function mapCryptoEventToAudit(
  type: CryptoEventType,
  imageId: string | null,
  detail: Record<string, unknown> | null
) {
  switch (type) {
    case CRYPTO_EVENT_TYPES.TMK_CREATE:
      return {
        action: 'create' as const,
        resourceType: 'encryption' as const,
        resourceId: `tmk:v${detail?.version || 1}`,
        status: 'success' as const,
        metadata: null,
      };

    case CRYPTO_EVENT_TYPES.TMK_ROTATE:
      return {
        action: 'update' as const,
        resourceType: 'encryption' as const,
        resourceId: `tmk:v${detail?.version || '?'}`,
        status: 'success' as const,
        metadata: null,
      };

    case CRYPTO_EVENT_TYPES.BUNDLE_EXPORT:
      return {
        action: 'create' as const,
        resourceType: 'encryption' as const,
        resourceId: `bundle:v${detail?.kver || '?'}`,
        status: 'success' as const,
        metadata: null,
      };

    case CRYPTO_EVENT_TYPES.TOKEN_GENERATE:
      return {
        action: 'create' as const,
        resourceType: 'encryption' as const,
        resourceId: imageId || 'token',
        status: 'success' as const,
        metadata: null,
      };

    case CRYPTO_EVENT_TYPES.IMG_ENCRYPT:
      // Image encryption is already logged when the image is created
      return null;

    default:
      return null;
  }
}
