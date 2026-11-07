-- Track each image's newest upload URL, so every URL works only once

ALTER TABLE images ADD COLUMN upload_token_id TEXT;
