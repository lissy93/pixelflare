-- Migration 010: Add referrer tracking to analytics_daily
-- Adds referrer field to capture the source URL/domain of image requests
-- Uses empty string '' as sentinel for aggregated totals (all referrers)

-- Create new table with referrer field
CREATE TABLE analytics_daily_new (
  owner TEXT NOT NULL,
  date TEXT NOT NULL,
  image_id TEXT NOT NULL DEFAULT '',    -- Empty string '' for user totals
  variant TEXT NOT NULL DEFAULT '',     -- Empty string '' for all variants
  country TEXT NOT NULL DEFAULT '',     -- Empty string '' for all countries
  referrer TEXT NOT NULL DEFAULT '',    -- Empty string '' for all referrers (aggregated)
  requests INTEGER NOT NULL DEFAULT 0,
  bandwidth_bytes INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (owner, date, image_id, variant, country, referrer)
) STRICT;

-- Copy existing data with default empty string for referrer
INSERT INTO analytics_daily_new (owner, date, image_id, variant, country, referrer, requests, bandwidth_bytes)
SELECT owner, date, image_id, variant, country, '', requests, bandwidth_bytes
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
  WHERE image_id = '' AND variant = '' AND country = '' AND referrer = '';

-- New index for referrer-specific queries
CREATE INDEX idx_analytics_daily_referrer
  ON analytics_daily(owner, referrer, date DESC)
  WHERE referrer != '';
