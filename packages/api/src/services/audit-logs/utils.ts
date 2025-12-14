/**
 * Audit Log Utility Functions
 * Helper functions for generating descriptions and extracting metadata
 */

import {
  AUDIT_LOG,
  type AuditAction,
  type AuditResourceType,
  type AuditStatus,
} from '@pixflare/config';
import type { AuditLogMetadata } from '@pixflare/shared/types';

/**
 * Generate a human-readable description for an audit log entry
 */
export function generateAuditDescription(params: {
  action: AuditAction;
  resourceType: AuditResourceType;
  resourceId: string | null;
  affectedCount: number;
  metadata?: AuditLogMetadata | null;
  status: AuditStatus;
}): string {
  const { action, resourceType, resourceId, affectedCount, metadata, status } = params;

  // Handle failed operations
  if (status === 'failed') {
    const errorMsg = metadata?.error ? `: ${metadata.error}` : '';
    return `Failed to ${action} ${resourceType}${resourceId ? ` ${resourceId}` : ''}${errorMsg}`;
  }

  // Handle bulk operations
  if (affectedCount > 1) {
    return `${capitalize(action)}d ${affectedCount} ${pluralize(resourceType, affectedCount)}`;
  }

  // Handle single operations
  const actionPast = getActionPastTense(action);
  const resourceName = resourceId || resourceType;

  // Add field information for updates
  if (action === 'update' && metadata?.fields && metadata.fields.length > 0) {
    const fields = metadata.fields.join(', ');
    return `${actionPast} ${fields} for ${resourceType} ${resourceName}`;
  }

  return `${actionPast} ${resourceType} ${resourceName}`;
}

/**
 * Extract changed fields from old and new objects
 * Compares two objects and returns array of changed field names
 */
export function extractChangedFields<T extends Record<string, unknown>>(
  oldData: Partial<T>,
  newData: Partial<T>
): string[] {
  const changed: string[] = [];

  for (const key in newData) {
    // eslint-disable-next-line security/detect-object-injection
    if (newData[key] !== oldData[key]) {
      changed.push(key);
    }
  }

  return changed;
}

/**
 * Truncate metadata JSON to prevent excessive storage
 */
export function truncateMetadata(metadata: AuditLogMetadata | null): string | null {
  if (!metadata) return null;

  const json = JSON.stringify(metadata);

  if (json.length <= AUDIT_LOG.MAX_METADATA_LENGTH) {
    return json;
  }

  // Truncate and add indicator
  const truncated = json.substring(0, AUDIT_LOG.MAX_METADATA_LENGTH - 20);
  return `${truncated}..."truncated"}`;
}

/**
 * Capitalize first letter of string
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Get past tense of action verb
 */
function getActionPastTense(action: AuditAction): string {
  const pastTenseMap: Record<AuditAction, string> = {
    create: 'Created',
    update: 'Updated',
    delete: 'Deleted',
    restore: 'Restored',
  };
  // eslint-disable-next-line security/detect-object-injection
  return pastTenseMap[action];
}

/**
 * Simple pluralize helper
 */
function pluralize(word: string, count: number): string {
  if (count === 1) return word;

  // Handle special cases
  const pluralMap: Record<string, string> = {
    image: 'images',
    album: 'albums',
    tag: 'tags',
    api_key: 'API keys',
    backup_config: 'backup configs',
    favourite: 'favourites',
    user: 'users',
    encryption: 'encryption operations',
  };

  // eslint-disable-next-line security/detect-object-injection
  return pluralMap[word] || `${word}s`;
}
