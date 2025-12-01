-- Migration: Create audit logs table for tracking user actions
-- This table stores a record of all mutations (create, update, delete operations)
-- with moderate detail including changed fields and failed operations

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  created_at TEXT NOT NULL,
  action TEXT NOT NULL,  -- 'create', 'update', 'delete', 'restore'
  resource_type TEXT NOT NULL,  -- 'image', 'album', 'tag', 'api_key', 'backup_config', 'favourite', 'user'
  resource_id TEXT,  -- Can be null for bulk operations or failed attempts
  status TEXT NOT NULL,  -- 'success', 'failed'
  affected_count INTEGER DEFAULT 1,  -- For bulk operations
  metadata TEXT,  -- JSON: { fields: ['description', 'tags'], error?: string, ip?: string }
  FOREIGN KEY (owner) REFERENCES users(owner) ON DELETE CASCADE
) STRICT;

-- Index for querying user's audit logs sorted by time (most common query)
CREATE INDEX IF NOT EXISTS idx_audit_logs_owner_created ON audit_logs(owner, created_at DESC);

-- Index for cleanup job to find old entries
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

-- Index for looking up logs by resource (e.g., "show me all changes to image X")
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource_type, resource_id);

-- Index for filtering by action type
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(owner, action);
