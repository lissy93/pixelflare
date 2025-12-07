-- Migration: Add image view and embed preferences to user settings
-- Description: Store user preferences for image viewing mode and embed code generation

-- Add image view preferences columns to user_settings table
ALTER TABLE user_settings ADD COLUMN image_view_mode TEXT DEFAULT 'regular' CHECK(image_view_mode IN ('regular', 'expanded'));
ALTER TABLE user_settings ADD COLUMN embed_url_format TEXT DEFAULT 'full' CHECK(embed_url_format IN ('full', 'short'));
ALTER TABLE user_settings ADD COLUMN embed_use_custom_domain INTEGER DEFAULT 0 CHECK(embed_use_custom_domain IN (0, 1));
ALTER TABLE user_settings ADD COLUMN embed_enabled_formats TEXT DEFAULT '["url","markdown","html","bbcode"]';
