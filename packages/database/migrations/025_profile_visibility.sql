-- Add profile visibility control
-- Allows users to make their public profile private
-- Default: 'public' for backward compatibility
-- Values: 'public', 'private'

ALTER TABLE users ADD COLUMN profile_visibility TEXT DEFAULT 'public';
