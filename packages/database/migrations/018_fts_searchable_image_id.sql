-- Migration 018: Make image_id searchable in FTS5
-- Allows users to search for images by their ID

-- Drop the old FTS triggers
DROP TRIGGER IF EXISTS images_fts_ai_delete;
DROP TRIGGER IF EXISTS images_fts_ai_update;
DROP TRIGGER IF EXISTS images_fts_ai_insert;
DROP TRIGGER IF EXISTS images_fts_tags_delete;
DROP TRIGGER IF EXISTS images_fts_tags_insert;
DROP TRIGGER IF EXISTS images_fts_delete;
DROP TRIGGER IF EXISTS images_fts_update;
DROP TRIGGER IF EXISTS images_fts_insert;
DROP TABLE IF EXISTS images_fts;

-- Create new FTS5 table with image_id as searchable field
CREATE VIRTUAL TABLE IF NOT EXISTS images_fts USING fts5(
  image_id,
  filename,
  alt,
  tags_csv,
  album_slug,
  ai_labels,
  ai_caption
);

-- Trigger: Insert new image into FTS index
CREATE TRIGGER IF NOT EXISTS images_fts_insert
AFTER INSERT ON images
BEGIN
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug, ai_labels, ai_caption)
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
    NEW.album_slug,
    COALESCE(
      (SELECT labels_json
       FROM image_ai
       WHERE image_id = NEW.id AND owner = NEW.owner),
      ''
    ),
    COALESCE(
      (SELECT caption
       FROM image_ai
       WHERE image_id = NEW.id AND owner = NEW.owner),
      ''
    )
  );
END;

-- Trigger: Update image in FTS index when image data changes
CREATE TRIGGER IF NOT EXISTS images_fts_update
AFTER UPDATE OF filename, alt, album_slug ON images
BEGIN
  DELETE FROM images_fts WHERE image_id = OLD.id;
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug, ai_labels, ai_caption)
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
    NEW.album_slug,
    COALESCE(
      (SELECT labels_json
       FROM image_ai
       WHERE image_id = NEW.id AND owner = NEW.owner),
      ''
    ),
    COALESCE(
      (SELECT caption
       FROM image_ai
       WHERE image_id = NEW.id AND owner = NEW.owner),
      ''
    )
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
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug, ai_labels, ai_caption)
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
    i.album_slug,
    COALESCE(
      (SELECT labels_json
       FROM image_ai
       WHERE image_id = i.id AND owner = i.owner),
      ''
    ),
    COALESCE(
      (SELECT caption
       FROM image_ai
       WHERE image_id = i.id AND owner = i.owner),
      ''
    )
  FROM images i
  WHERE i.id = NEW.image_id;
END;

-- Trigger: Update FTS when tags are removed from an image
CREATE TRIGGER IF NOT EXISTS images_fts_tags_delete
AFTER DELETE ON image_tags
BEGIN
  DELETE FROM images_fts WHERE image_id = OLD.image_id;
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug, ai_labels, ai_caption)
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
    i.album_slug,
    COALESCE(
      (SELECT labels_json
       FROM image_ai
       WHERE image_id = i.id AND owner = i.owner),
      ''
    ),
    COALESCE(
      (SELECT caption
       FROM image_ai
       WHERE image_id = i.id AND owner = i.owner),
      ''
    )
  FROM images i
  WHERE i.id = OLD.image_id;
END;

-- Trigger: Update FTS when AI analysis is added or updated
CREATE TRIGGER IF NOT EXISTS images_fts_ai_insert
AFTER INSERT ON image_ai
BEGIN
  DELETE FROM images_fts WHERE image_id = NEW.image_id;
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug, ai_labels, ai_caption)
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
    i.album_slug,
    COALESCE(NEW.labels_json, ''),
    COALESCE(NEW.caption, '')
  FROM images i
  WHERE i.id = NEW.image_id AND i.owner = NEW.owner;
END;

-- Trigger: Update FTS when AI analysis is updated
CREATE TRIGGER IF NOT EXISTS images_fts_ai_update
AFTER UPDATE OF labels_json, caption ON image_ai
BEGIN
  DELETE FROM images_fts WHERE image_id = OLD.image_id;
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug, ai_labels, ai_caption)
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
    i.album_slug,
    COALESCE(NEW.labels_json, ''),
    COALESCE(NEW.caption, '')
  FROM images i
  WHERE i.id = NEW.image_id AND i.owner = NEW.owner;
END;

-- Trigger: Update FTS when AI analysis is deleted
CREATE TRIGGER IF NOT EXISTS images_fts_ai_delete
AFTER DELETE ON image_ai
BEGIN
  DELETE FROM images_fts WHERE image_id = OLD.image_id;
  INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug, ai_labels, ai_caption)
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
    i.album_slug,
    '',
    ''
  FROM images i
  WHERE i.id = OLD.image_id AND i.owner = OLD.owner;
END;

-- Populate FTS index with existing images and their AI data
INSERT INTO images_fts(image_id, filename, alt, tags_csv, album_slug, ai_labels, ai_caption)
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
  i.album_slug,
  COALESCE(
    (SELECT labels_json
     FROM image_ai
     WHERE image_id = i.id AND owner = i.owner),
    ''
  ) as ai_labels,
  COALESCE(
    (SELECT caption
     FROM image_ai
     WHERE image_id = i.id AND owner = i.owner),
    ''
  ) as ai_caption
FROM images i
WHERE i.deleted_at IS NULL;
