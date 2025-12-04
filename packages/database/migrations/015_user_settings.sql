-- User Settings Table
-- Stores user preferences for appearance, accessibility, and upload defaults
-- Uses hybrid approach: individual columns for common settings, JSON for complex objects

CREATE TABLE IF NOT EXISTS user_settings (
  owner                  TEXT PRIMARY KEY NOT NULL,

  -- Appearance settings (individual columns for easy querying)
  theme                  TEXT NOT NULL DEFAULT 'auto',
  language               TEXT NOT NULL DEFAULT 'en',

  -- Complex settings stored as JSON for flexibility
  accessibility_settings TEXT NOT NULL DEFAULT '{}',  -- JSON: {reduceMotion, highContrast, etc.}
  upload_defaults        TEXT NOT NULL DEFAULT '{}',  -- JSON: {license, album, stripMetadata, etc.}

  -- Timestamps
  created_at             TEXT NOT NULL,
  updated_at             TEXT NOT NULL,

  FOREIGN KEY (owner) REFERENCES users(owner) ON DELETE CASCADE
);

-- Index for faster lookups (though primary key already provides this)
CREATE INDEX IF NOT EXISTS user_settings_owner_idx ON user_settings(owner);
