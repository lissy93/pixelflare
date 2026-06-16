-- Index for owner-scoped image listings sorted by newest first
CREATE INDEX IF NOT EXISTS idx_images_owner_deleted_created ON images(owner, deleted_at, created_at);
