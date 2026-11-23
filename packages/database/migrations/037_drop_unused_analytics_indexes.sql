-- Drop two analytics_daily indexes that no query needs, as they only slow down writes
-- The referrer one also led the daily rollup to read an owner's whole history, not just the day

DROP INDEX IF EXISTS idx_analytics_daily_referrer;
DROP INDEX IF EXISTS idx_analytics_daily_format;
