-- Migration: Add saved custom variants to user settings
-- Allows users to save custom transform parameter combinations for reuse

ALTER TABLE user_settings
ADD COLUMN saved_custom_variants TEXT NOT NULL DEFAULT '[]';
