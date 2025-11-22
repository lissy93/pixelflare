-- Migration 008: Analytics Aggregation Tables
-- Creates tables for storing aggregated CDN analytics data from Analytics Engine
-- This provides long-term storage (90+ days) and efficient querying for dashboards

-- Daily aggregated analytics per user/image/variant/country
-- Used for historical trends and per-image consumption stats
CREATE TABLE IF NOT EXISTS analytics_daily (
  owner TEXT NOT NULL,
  date TEXT NOT NULL, -- YYYY-MM-DD format
  image_id TEXT,      -- NULL for user totals, specific ID for per-image stats
  variant TEXT,       -- Image variant (original, w1024, thumb, etc.)
  country TEXT,       -- ISO country code (from CF-IPCountry header)
  requests INTEGER NOT NULL DEFAULT 0,
  bandwidth_bytes INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (owner, date, image_id, variant, country)
) STRICT;

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_analytics_daily_owner_date
  ON analytics_daily(owner, date DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_daily_image
  ON analytics_daily(image_id, date DESC)
  WHERE image_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_analytics_daily_user_totals
  ON analytics_daily(owner, date DESC)
  WHERE image_id IS NULL AND variant IS NULL AND country IS NULL;

-- Monthly aggregated totals for quick dashboard queries
-- Pre-computed monthly sums to avoid scanning daily data
CREATE TABLE IF NOT EXISTS analytics_monthly (
  owner TEXT NOT NULL,
  year_month TEXT NOT NULL, -- YYYY-MM format
  requests INTEGER NOT NULL DEFAULT 0,
  bandwidth_bytes INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (owner, year_month)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_analytics_monthly_owner
  ON analytics_monthly(owner, year_month DESC);

-- Metadata tracking table for aggregation jobs
-- Tracks when daily aggregation was last run to avoid duplicates
CREATE TABLE IF NOT EXISTS analytics_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
) STRICT;

-- Insert initial metadata
INSERT OR IGNORE INTO analytics_meta (key, value)
VALUES ('last_aggregation_date', '1970-01-01');
