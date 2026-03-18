export interface AuditLogMetadata {
  fields?: string[];
  error?: string;
  ip?: string;
  bulkIds?: string[];
  operation?: string;
}

export interface AuditLogResource {
  id: string;
  created_at: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  status: string;
  affected_count: number;
  description: string;
}

export interface AuditLogStats {
  total_entries: number;
  additions: number;
  updates: number;
  deletions: number;
  restores: number;
  failed_operations: number;
}

export interface AuditLogTimelineEntry {
  date: string;
  action: string;
  count: number;
}

export interface ListAuditLogsParams {
  limit?: number;
  cursor?: string;
  action?: string;
  resource_type?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
}
