-- Migration 029: Add format tracking to analytics_daily
-- Adds requested_format field to track image format conversions (webp, avif, jpeg, etc.)
-- Uses empty string '' as sentinel for no conversion / original format served

-- Create new table with requested_format field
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
  PRIMARY KEY (owner, date, image_id, variant, requested_format, country, referrer)
) STRICT;

-- Copy existing data with default empty string for requested_format
INSERT INTO analytics_daily_new (owner, date, image_id, variant, requested_format, country, referrer, requests, bandwidth_bytes)
SELECT owner, date, image_id, variant, '', country, referrer, requests, bandwidth_bytes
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

-- New index for format-specific queries
CREATE INDEX idx_analytics_daily_format
  ON analytics_daily(owner, requested_format, date DESC)
  WHERE requested_format != '';
