/**
 * Audit Log Configuration
 * Settings for audit logging functionality
 */

export const AUDIT_LOG = {
  /**
   * Whether audit logging is enabled by default
   * Can be overridden by AUDIT_LOG_ENABLED env var
   */
  ENABLED_DEFAULT: true,

  /**
   * Number of days to retain audit log entries
   * Entries older than this will be deleted by the cleanup job
   */
  RETENTION_DAYS: 30,

  /**
   * Delay before writing audit logs (milliseconds)
   * Small delay to reduce blocking on critical path
   */
  BATCH_WRITE_DELAY_MS: 100,

  /**
   * Maximum length for metadata JSON string
   * Prevents excessive storage usage
   */
  MAX_METADATA_LENGTH: 500,
} as const;

/**
 * Audit log action types
 */
export type AuditAction = 'create' | 'update' | 'delete' | 'restore';

/**
 * Resource types that can be audited
 */
export type AuditResourceType =
  | 'image'
  | 'album'
  | 'tag'
  | 'api_key'
  | 'backup_config'
  | 'favourite'
  | 'user'
  | 'encryption';

/**
 * Audit log entry status
 */
export type AuditStatus = 'success' | 'failed';
