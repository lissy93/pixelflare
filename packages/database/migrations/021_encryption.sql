-- Migration: Add image encryption support
-- Enables opt-in encryption for images with user-controlled master keys

-- Add encryption columns to images table
ALTER TABLE images
ADD COLUMN is_encrypted INTEGER NOT NULL DEFAULT 0;

ALTER TABLE images
ADD COLUMN key_version INTEGER;

-- Add TMK tracking to users table
ALTER TABLE users
ADD COLUMN tmk_version INTEGER NOT NULL DEFAULT 1;

ALTER TABLE users
ADD COLUMN tmk_kv_key TEXT;

-- Create crypto_events audit log table
CREATE TABLE IF NOT EXISTS crypto_events (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  image_id TEXT,  -- Nullable for owner-level operations (TMK create/rotate)
  type TEXT NOT NULL,  -- 'tmk_create', 'tmk_rotate', 'img_encrypt', 'bundle_export'
  detail TEXT,  -- JSON blob with operation-specific metadata
  created_at TEXT NOT NULL,
  FOREIGN KEY (owner) REFERENCES users(owner) ON DELETE CASCADE,
  FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE CASCADE
) STRICT;

-- Index for querying user's crypto events sorted by time
CREATE INDEX IF NOT EXISTS idx_crypto_events_owner_created ON crypto_events(owner, created_at DESC);

-- Index for querying events by type
CREATE INDEX IF NOT EXISTS idx_crypto_events_type ON crypto_events(owner, type);

-- Index for querying events by image
CREATE INDEX IF NOT EXISTS idx_crypto_events_image ON crypto_events(image_id);

-- Index for finding encrypted images by owner
CREATE INDEX IF NOT EXISTS idx_images_encrypted ON images(owner, is_encrypted) WHERE is_encrypted = 1;
