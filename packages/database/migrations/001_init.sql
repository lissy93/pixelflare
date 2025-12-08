-- Pixelflare CDN - Initial Schema Migration
-- Creates all core tables for users, albums, images, tags, and API keys

-- ============================================================================
-- USERS
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  owner        TEXT PRIMARY KEY NOT NULL,
  display_name TEXT,
  email        TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);

-- ============================================================================
-- ALBUMS
-- ============================================================================

CREATE TABLE IF NOT EXISTS albums (
  owner        TEXT NOT NULL,
  album_slug   TEXT NOT NULL,
  title        TEXT NOT NULL,
  description  TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  PRIMARY KEY (owner, album_slug),
  FOREIGN KEY (owner) REFERENCES users(owner)
);

-- ============================================================================
-- IMAGES
-- ============================================================================

CREATE TABLE IF NOT EXISTS images (
  id               TEXT PRIMARY KEY NOT NULL,
  owner            TEXT NOT NULL,
  filename         TEXT NOT NULL,
  album_slug       TEXT NOT NULL,
  content_type     TEXT,
  size_bytes       INTEGER,
  width            INTEGER,
  height           INTEGER,
  alt              TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  strip_metadata   INTEGER NOT NULL DEFAULT 0,
  uploaded         INTEGER NOT NULL DEFAULT 0,
  variants_ready   TEXT NOT NULL DEFAULT '[]',
  deleted_at       TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  last_accessed_at TEXT,
  FOREIGN KEY (owner) REFERENCES users(owner)
);

CREATE UNIQUE INDEX IF NOT EXISTS images_owner_filename_unique
  ON images(owner, filename);

-- ============================================================================
-- IMAGE_TAGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS image_tags (
  image_id    TEXT NOT NULL,
  owner       TEXT NOT NULL,
  tag_slug    TEXT NOT NULL,
  PRIMARY KEY (image_id, tag_slug),
  FOREIGN KEY (image_id) REFERENCES images(id),
  FOREIGN KEY (owner) REFERENCES users(owner)
);

CREATE INDEX IF NOT EXISTS image_tags_owner_tag_slug_idx
  ON image_tags(owner, tag_slug);

-- ============================================================================
-- API_KEYS
-- ============================================================================

CREATE TABLE IF NOT EXISTS api_keys (
  key_id       TEXT PRIMARY KEY NOT NULL,
  owner        TEXT NOT NULL,
  key_hash     TEXT NOT NULL,
  scopes       TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  revoked_at   TEXT,
  last_used_at TEXT,
  FOREIGN KEY (owner) REFERENCES users(owner)
);
