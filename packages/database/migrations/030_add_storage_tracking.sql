-- Migration 030: Add storage tracking to analytics_daily
-- Adds total_images and total_bytes fields to track daily storage snapshots
-- These fields are populated only for user totals rows (where all dimensions are empty strings)

-- Create new table with storage tracking fields
CREATE TABLE analytics_daily_new (
  owner TEXT NOT NULL,
  date TEXT NOT NULL,
  image_id TEXT NOT NULL DEFAULT '',      -- Empty string '' for user totals
  variant TEXT NOT NULL DEFAULT '',       -- Empty string '' for all variants
  requested_format TEXT NOT NULL DEFAULT '', -- Empty string '' for no conversion
  country TEXT NOT NULL DEFAULT '',       -- Empty string '' for all countries
  referrer TEXT NOT NULL DEFAULT '',      -- Empty string '' for all referrers
  requests INTEGER NOT NULL DEFAULT 0,
  bandwidth_bytes INTEGER NOT NULL DEFAULT 0,
  total_images INTEGER NOT NULL DEFAULT 0,    -- Storage snapshot: total images (user totals only)
  total_bytes INTEGER NOT NULL DEFAULT 0,     -- Storage snapshot: total bytes (user totals only)
  PRIMARY KEY (owner, date, image_id, variant, requested_format, country, referrer)
) STRICT;

-- Copy existing data with default 0 for storage fields
INSERT INTO analytics_daily_new (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes, total_images, total_bytes)
SELECT owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes, 0, 0
FROM analytics_daily;

-- Drop old table
DROP TABLE analytics_daily;

-- Rename new table to original name
ALTER TABLE analytics_daily_new RENAME TO analytics_daily;

-- Recreate indexes
CREATE INDEX idx_analytics_daily_owner_date
  ON analytics_daily(owner, date DESC);

CREATE INDEX idx_analytics_daily_image
  ON analytics_daily(image_id, date DESC)
  WHERE image_id != '';

CREATE INDEX idx_analytics_daily_user_totals
  ON analytics_daily(owner, date DESC)
  WHERE image_id = '' AND variant = '' AND requested_format = '' AND country = '' AND referrer = '';

CREATE INDEX idx_analytics_daily_referrer
  ON analytics_daily(owner, referrer, date DESC)
  WHERE referrer != '';

CREATE INDEX idx_analytics_daily_format
  ON analytics_daily(owner, requested_format, date DESC)
  WHERE requested_format != '';
