-- Add colour and favourite settings to albums
-- color: palette name shared with tags (nullable, no colour set)
-- is_favourited: favourited albums sort first in listings

ALTER TABLE albums ADD COLUMN color TEXT;

ALTER TABLE albums ADD COLUMN is_favourited INTEGER NOT NULL DEFAULT 0;
