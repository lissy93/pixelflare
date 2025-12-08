-- Pixelflare CDN - Image Aliases Migration
-- Adds optional alias table for backward compatibility when renaming/moving images

CREATE TABLE IF NOT EXISTS image_aliases (
  alias_owner       TEXT NOT NULL,
  alias_album_slug  TEXT NOT NULL,
  alias_filename    TEXT NOT NULL,
  image_id          TEXT NOT NULL,
  created_at        TEXT NOT NULL,
  PRIMARY KEY (alias_owner, alias_album_slug, alias_filename),
  FOREIGN KEY (image_id) REFERENCES images(id)
);
