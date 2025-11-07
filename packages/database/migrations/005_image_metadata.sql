-- Add new metadata fields to images table

ALTER TABLE images ADD COLUMN nsfw INTEGER NOT NULL DEFAULT 0;
ALTER TABLE images ADD COLUMN license TEXT NOT NULL DEFAULT 'none';
ALTER TABLE images ADD COLUMN visibility TEXT NOT NULL DEFAULT 'public';
ALTER TABLE images ADD COLUMN expiration_date TEXT;

-- Create index for expiration_date to efficiently find expired images
CREATE INDEX IF NOT EXISTS images_expiration_date_idx ON images(expiration_date) WHERE expiration_date IS NOT NULL;
