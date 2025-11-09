-- PixelFlare CDN - FTS5 Search Migration
-- Creates FTS5 virtual table for full-text search with triggers to maintain index

-- ============================================================================
-- FTS5 SEARCH INDEX
-- ============================================================================

-- FTS5 table with image_id column for joining back to images table
-- Not using contentless mode to avoid rowid mapping issues with text IDs
CREATE VIRTUAL TABLE IF NOT EXISTS images_fts USING fts5(
  image_id UNINDEXED,  -- store ID but don't index it
  filename,
  alt,
  tags_csv,
  album_slug
);

-- ============================================================================
-- TRIGGERS TO MAINTAIN FTS INDEX
-- ============================================================================

-- Trigger: Insert new image into FTS index
CREATE TRIGGER IF NOT EXISTS images_fts_insert
AFTER INSERT ON images
BEGIN
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug)
  VALUES (
    NEW.id,
    NEW.filename,
    COALESCE(NEW.alt, ''),
    -- Get comma-separated tags for this image
    COALESCE(
      (SELECT GROUP_CONCAT(tag_slug, ',')
       FROM image_tags
       WHERE image_id = NEW.id),
      ''
    ),
    NEW.album_slug
  );
END;

-- Trigger: Update image in FTS index when image data changes
CREATE TRIGGER IF NOT EXISTS images_fts_update
AFTER UPDATE OF filename, alt, album_slug ON images
BEGIN
  DELETE FROM images_fts WHERE image_id = OLD.id;
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug)
  VALUES (
    NEW.id,
    NEW.filename,
    COALESCE(NEW.alt, ''),
    COALESCE(
      (SELECT GROUP_CONCAT(tag_slug, ',')
       FROM image_tags
       WHERE image_id = NEW.id),
      ''
    ),
    NEW.album_slug
  );
END;

-- Trigger: Delete image from FTS index
CREATE TRIGGER IF NOT EXISTS images_fts_delete
AFTER DELETE ON images
BEGIN
  DELETE FROM images_fts WHERE image_id = OLD.id;
END;

-- Trigger: Update FTS when tags are added to an image
CREATE TRIGGER IF NOT EXISTS images_fts_tags_insert
AFTER INSERT ON image_tags
BEGIN
  DELETE FROM images_fts WHERE image_id = NEW.image_id;
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug)
  SELECT
    i.id,
    i.filename,
    COALESCE(i.alt, ''),
    COALESCE(
      (SELECT GROUP_CONCAT(tag_slug, ',')
       FROM image_tags
       WHERE image_id = i.id),
      ''
    ),
    i.album_slug
  FROM images i
  WHERE i.id = NEW.image_id;
END;

-- Trigger: Update FTS when tags are removed from an image
CREATE TRIGGER IF NOT EXISTS images_fts_tags_delete
AFTER DELETE ON image_tags
BEGIN
  DELETE FROM images_fts WHERE image_id = OLD.image_id;
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug)
  SELECT
    i.id,
    i.filename,
    COALESCE(i.alt, ''),
    COALESCE(
      (SELECT GROUP_CONCAT(tag_slug, ',')
       FROM image_tags
       WHERE image_id = i.id),
      ''
    ),
    i.album_slug
  FROM images i
  WHERE i.id = OLD.image_id;
END;

-- ============================================================================
-- POPULATE EXISTING DATA
-- ============================================================================

-- Populate FTS index with existing images
INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug)
SELECT
  i.id,
  i.filename,
  COALESCE(i.alt, '') as alt,
  COALESCE(
    (SELECT GROUP_CONCAT(tag_slug, ',')
     FROM image_tags
     WHERE image_id = i.id),
    ''
  ) as tags_csv,
  i.album_slug
FROM images i
WHERE i.deleted_at IS NULL;
