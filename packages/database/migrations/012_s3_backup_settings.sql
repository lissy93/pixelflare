-- Add S3 backup configuration and tracking
-- Migration: 012_s3_backup_settings.sql

-- User S3 backup configurations
CREATE TABLE IF NOT EXISTS user_backup_configs (
  owner TEXT PRIMARY KEY,
  enabled INTEGER DEFAULT 0,
  s3_endpoint TEXT NOT NULL,
  s3_region TEXT NOT NULL,
  s3_bucket TEXT NOT NULL,
  s3_path_prefix TEXT DEFAULT '',
  s3_access_key_id_hash TEXT NOT NULL,
  last_tested_at TEXT,
  test_status TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_sync_at TEXT,
  FOREIGN KEY (owner) REFERENCES users(owner)
);

-- Add backup tracking columns to images table
ALTER TABLE images ADD COLUMN backup_status TEXT DEFAULT 'pending';
ALTER TABLE images ADD COLUMN backup_synced_at TEXT;
ALTER TABLE images ADD COLUMN backup_s3_key TEXT;
ALTER TABLE images ADD COLUMN backup_error TEXT;

-- Create indexes for efficient backup queries
CREATE INDEX IF NOT EXISTS idx_images_backup_status ON images(backup_status) WHERE backup_status = 'pending';
CREATE INDEX IF NOT EXISTS idx_images_backup_pending ON images(owner, backup_status, uploaded, deleted_at);
CREATE INDEX IF NOT EXISTS idx_backup_configs_enabled ON user_backup_configs(enabled) WHERE enabled = 1;
