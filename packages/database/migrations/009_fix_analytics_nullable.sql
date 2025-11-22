-- Migration 009: Fix analytics_daily to use sentinel values instead of NULL
-- NULL values cannot be used in PRIMARY KEY constraints
-- Use empty string '' as sentinel for user totals aggregation

-- Drop and recreate the table with proper design
DROP TABLE IF EXISTS analytics_daily;

CREATE TABLE analytics_daily (
  owner TEXT NOT NULL,
  date TEXT NOT NULL,
  image_id TEXT NOT NULL DEFAULT '',  -- Empty string '' for user totals
  variant TEXT NOT NULL DEFAULT '',   -- Empty string '' for all variants
  country TEXT NOT NULL DEFAULT '',   -- Empty string '' for all countries
  requests INTEGER NOT NULL DEFAULT 0,
  bandwidth_bytes INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (owner, date, image_id, variant, country)
) STRICT;

-- Recreate indexes
CREATE INDEX idx_analytics_daily_owner_date
  ON analytics_daily(owner, date DESC);

CREATE INDEX idx_analytics_daily_image
  ON analytics_daily(image_id, date DESC)
  WHERE image_id != '';

CREATE INDEX idx_analytics_daily_user_totals
  ON analytics_daily(owner, date DESC)
  WHERE image_id = '' AND variant = '' AND country = '';
