-- Add cf_sub field to users table for Cloudflare Access subject tracking
ALTER TABLE users ADD COLUMN cf_sub text;

-- Create unique index on cf_sub
CREATE UNIQUE INDEX users_cf_sub_unique ON users (cf_sub);
