/**
 * User Settings Service
 * Handles user preferences for appearance, accessibility, and upload defaults
 */

import type { D1Database } from '@cloudflare/workers-types';
import type {
  UserSettingsResponse,
  AccessibilitySettings,
  UploadDefaults,
} from '@pixflare/shared/types';
import { logger } from '@/lib/logger';

// Default settings for new users
const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  reduceMotion: false,
  highContrast: false,
  largeText: false,
  dyslexiaFont: false,
  underlineLinks: false,
  enhancedFocus: false,
  reducedTransparency: false,
  touchTargets: false,
};

const DEFAULT_UPLOAD: UploadDefaults = {
  license: undefined,
  album: undefined,
  stripMetadata: true,
  preserveExtension: true,
  visibility: 'public',
  expiration: undefined,
};

/**
 * Get user settings with fallback to defaults
 */
export async function getUserSettings(
  db: D1Database,
  owner: string
): Promise<UserSettingsResponse> {
  const stmt = db.prepare(
    `SELECT theme, language, accessibility_settings, upload_defaults,
            image_view_mode, embed_url_format, embed_use_custom_domain, embed_enabled_formats
     FROM user_settings
     WHERE owner = ?`
  );

  const result = await stmt.bind(owner).first<{
    theme: string;
    language: string;
    accessibility_settings: string;
    upload_defaults: string;
    image_view_mode: string;
    embed_url_format: string;
    embed_use_custom_domain: number;
    embed_enabled_formats: string;
  }>();

  // If no settings exist, return defaults
  if (!result) {
    return {
      theme: 'auto',
      language: 'en',
      accessibility: DEFAULT_ACCESSIBILITY,
      upload: DEFAULT_UPLOAD,
      image_view_mode: 'regular',
      embed_url_format: 'full',
      embed_use_custom_domain: false,
      embed_enabled_formats: ['url', 'markdown', 'html', 'bbcode'],
    };
  }

  // Parse JSON columns
  let accessibility: AccessibilitySettings = DEFAULT_ACCESSIBILITY;
  let upload: UploadDefaults = DEFAULT_UPLOAD;
  let embedEnabledFormats: string[] = ['url', 'markdown', 'html', 'bbcode'];

  try {
    accessibility = { ...DEFAULT_ACCESSIBILITY, ...JSON.parse(result.accessibility_settings) };
  } catch (err) {
    logger.error('Failed to parse accessibility_settings, using defaults', err, { owner });
  }

  try {
    upload = { ...DEFAULT_UPLOAD, ...JSON.parse(result.upload_defaults) };
  } catch (err) {
    logger.error('Failed to parse upload_defaults, using defaults', err, { owner });
  }

  try {
    embedEnabledFormats = JSON.parse(result.embed_enabled_formats);
  } catch (err) {
    logger.error('Failed to parse embed_enabled_formats, using defaults', err, { owner });
  }

  return {
    theme: (result.theme || 'auto') as UserSettingsResponse['theme'],
    language: (result.language || 'en') as UserSettingsResponse['language'],
    accessibility,
    upload,
    image_view_mode: (result.image_view_mode || 'regular') as UserSettingsResponse['image_view_mode'],
    embed_url_format: (result.embed_url_format || 'full') as UserSettingsResponse['embed_url_format'],
    embed_use_custom_domain: Boolean(result.embed_use_custom_domain),
    embed_enabled_formats: embedEnabledFormats,
  };
}

/**
 * Upsert user settings (insert or update)
 */
export async function upsertUserSettings(
  db: D1Database,
  owner: string,
  settings: Partial<UserSettingsResponse>
): Promise<UserSettingsResponse> {
  const now = new Date().toISOString();

  // Get existing settings first
  const existing = await getUserSettings(db, owner);

  // Merge with existing settings
  const merged = {
    theme: settings.theme ?? existing.theme,
    language: settings.language ?? existing.language,
    accessibility: { ...existing.accessibility, ...settings.accessibility },
    upload: { ...existing.upload, ...settings.upload },
    image_view_mode: settings.image_view_mode ?? existing.image_view_mode,
    embed_url_format: settings.embed_url_format ?? existing.embed_url_format,
    embed_use_custom_domain: settings.embed_use_custom_domain ?? existing.embed_use_custom_domain,
    embed_enabled_formats: settings.embed_enabled_formats ?? existing.embed_enabled_formats,
  };

  // Serialize JSON columns
  const accessibilityJson = JSON.stringify(merged.accessibility);
  const uploadJson = JSON.stringify(merged.upload);
  const embedEnabledFormatsJson = JSON.stringify(merged.embed_enabled_formats);

  // Upsert query
  const stmt = db.prepare(
    `INSERT INTO user_settings (owner, theme, language, accessibility_settings, upload_defaults,
                                 image_view_mode, embed_url_format, embed_use_custom_domain, embed_enabled_formats,
                                 created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (owner) DO UPDATE SET
       theme = excluded.theme,
       language = excluded.language,
       accessibility_settings = excluded.accessibility_settings,
       upload_defaults = excluded.upload_defaults,
       image_view_mode = excluded.image_view_mode,
       embed_url_format = excluded.embed_url_format,
       embed_use_custom_domain = excluded.embed_use_custom_domain,
       embed_enabled_formats = excluded.embed_enabled_formats,
       updated_at = excluded.updated_at`
  );

  await stmt
    .bind(
      owner,
      merged.theme,
      merged.language,
      accessibilityJson,
      uploadJson,
      merged.image_view_mode,
      merged.embed_url_format,
      merged.embed_use_custom_domain ? 1 : 0,
      embedEnabledFormatsJson,
      now,
      now
    )
    .run();

  return merged;
}
