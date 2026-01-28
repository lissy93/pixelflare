/**
 * Cleanup and Retention Configuration
 */

/**
 * Number of hours to retain orphaned uploads (uploaded=0) before cleanup
 * These are image records where metadata was created but file upload never completed
 */
export const ORPHANED_UPLOAD_RETENTION_HOURS = 24;
