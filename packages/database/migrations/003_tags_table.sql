-- Pixelflare CDN - Tags Table Migration
-- Adds a dedicated tags table with metadata (description, color)

-- ============================================================================
-- TAGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS tags (
  owner       TEXT NOT NULL,
  tag_slug    TEXT NOT NULL,
  description TEXT,
  color       TEXT,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  PRIMARY KEY (owner, tag_slug),
  FOREIGN KEY (owner) REFERENCES users(owner)
);

CREATE INDEX IF NOT EXISTS tags_owner_idx
  ON tags(owner);
