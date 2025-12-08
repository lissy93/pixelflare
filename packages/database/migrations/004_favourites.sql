-- Pixelflare CDN - Favourites Table Migration
-- Adds ability for users to favourite images

-- ============================================================================
-- FAVOURITES
-- ============================================================================

CREATE TABLE IF NOT EXISTS favourites (
  owner      TEXT NOT NULL,
  image_id   TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (owner, image_id),
  FOREIGN KEY (owner) REFERENCES users(owner),
  FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS favourites_owner_idx
  ON favourites(owner);

CREATE INDEX IF NOT EXISTS favourites_image_id_idx
  ON favourites(image_id);

CREATE INDEX IF NOT EXISTS favourites_created_at_idx
  ON favourites(created_at);
