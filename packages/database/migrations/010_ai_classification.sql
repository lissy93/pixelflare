-- Migration 010: AI Image Classification
-- Creates tables for storing AI-generated image analysis data
-- Includes: labels, captions, dominant colors, NSFW scores, embeddings

-- AI analysis results per image
-- Stores classification labels, captions, colors, and NSFW scores
CREATE TABLE IF NOT EXISTS image_ai (
  owner TEXT NOT NULL,
  image_id TEXT NOT NULL,
  analyzed_at TEXT NOT NULL DEFAULT (datetime('now')),

  -- Classification results
  labels_json TEXT,       -- JSON array of label strings
  label_scores_json TEXT, -- JSON array of confidence scores (0.0-1.0)

  -- Caption for alt text and embeddings
  caption TEXT,

  -- Dominant colors (JSON array of {r,g,b,percentage} objects)
  colors_json TEXT,

  -- NSFW detection (optional)
  nsfw_score REAL,       -- 0.0-1.0 confidence score
  nsfw_flagged INTEGER DEFAULT 0, -- Boolean flag (1 = flagged)

  -- Processing metadata
  model_version TEXT,    -- Track which AI model was used
  processing_time_ms INTEGER, -- Performance tracking

  PRIMARY KEY (owner, image_id),
  FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE CASCADE
) STRICT;

-- Index for querying images by owner
CREATE INDEX IF NOT EXISTS idx_image_ai_owner
  ON image_ai(owner);

-- Index for finding NSFW flagged images
CREATE INDEX IF NOT EXISTS idx_image_ai_nsfw
  ON image_ai(nsfw_flagged)
  WHERE nsfw_flagged = 1;

-- Index for recently analyzed images
CREATE INDEX IF NOT EXISTS idx_image_ai_analyzed_at
  ON image_ai(analyzed_at DESC);
