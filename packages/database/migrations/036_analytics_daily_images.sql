-- Per-image daily totals, for the flows view and sorting images by requests
-- Filled in by the same rollup as analytics_daily_dimensions, so these read a few rows per day

CREATE TABLE analytics_daily_images (
  owner TEXT NOT NULL,
  date TEXT NOT NULL,
  image_id TEXT NOT NULL,
  variant TEXT NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  bandwidth_bytes INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (owner, date, image_id, variant)
) STRICT, WITHOUT ROWID;

-- For replacing a day on rollup and for retention cleanup
CREATE INDEX idx_analytics_daily_images_date
  ON analytics_daily_images(date);

-- Start the rollup run afresh, so both rollup tables cover the same days
DELETE FROM analytics_meta
  WHERE key IN ('dimensions_rolled_up_from', 'dimensions_rolled_up_through');
