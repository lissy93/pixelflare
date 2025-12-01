-- Add plan tier column to users table
-- Supports free, starter, and pro tiers
-- Default: free

ALTER TABLE users ADD COLUMN plan_tier TEXT NOT NULL DEFAULT 'free';

CREATE INDEX IF NOT EXISTS idx_users_plan_tier ON users(plan_tier);
