-- Migration 022: Public Profiles and Permissions

-- Add profile fields to users table
ALTER TABLE users ADD COLUMN name TEXT;
ALTER TABLE users ADD COLUMN profile_picture TEXT;
ALTER TABLE users ADD COLUMN bio TEXT;
ALTER TABLE users ADD COLUMN website TEXT;
ALTER TABLE users ADD COLUMN github TEXT;

-- Add permission field to images table
-- Values: 'public', 'private', 'inherit' (default)
ALTER TABLE images ADD COLUMN permission TEXT DEFAULT 'inherit';

-- Add permission field to albums table
-- Values: 'public', 'private' (default)
ALTER TABLE albums ADD COLUMN permission TEXT DEFAULT 'private';

-- Create index for efficient permission queries
CREATE INDEX IF NOT EXISTS idx_images_permission ON images(owner, permission) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_albums_permission ON albums(owner, permission);
