-- Pre-aggregated daily breakdowns, so the stats dashboard reads a few rows per day
-- analytics_daily has a row per image/variant/format/country/referrer combo, which is a lot to
-- sum over 90 days. The nightly job fills this in, newest days first, a few days per night,
-- so nothing heavy runs here. Until a day is in, it's read from analytics_daily as before

CREATE TABLE analytics_daily_dimensions (
  owner TEXT NOT NULL,
  dimension TEXT NOT NULL,                -- variant, format, country or referrer
  date TEXT NOT NULL,
  value TEXT NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  bandwidth_bytes INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (owner, dimension, date, value)
) STRICT, WITHOUT ROWID;

-- For replacing a day on rollup and for retention cleanup
CREATE INDEX idx_analytics_daily_dimensions_date
  ON analytics_daily_dimensions(date);

-- Finds a day's active owners from their totals row, without scanning every row for that day
CREATE INDEX idx_analytics_daily_totals_date
  ON analytics_daily(date)
  WHERE image_id = '' AND variant = '' AND requested_format = '' AND country = '' AND referrer = '';
