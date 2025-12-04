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
    `SELECT theme, language, accessibility_settings, upload_defaults
     FROM user_settings
     WHERE owner = ?`
  );

  const result = await stmt.bind(owner).first<{
    theme: string;
    language: string;
    accessibility_settings: string;
    upload_defaults: string;
  }>();

  // If no settings exist, return defaults
  if (!result) {
    return {
      theme: 'auto',
      language: 'en',
      accessibility: DEFAULT_ACCESSIBILITY,
      upload: DEFAULT_UPLOAD,
    };
  }

  // Parse JSON columns
  let accessibility: AccessibilitySettings = DEFAULT_ACCESSIBILITY;
  let upload: UploadDefaults = DEFAULT_UPLOAD;

  try {
    accessibility = { ...DEFAULT_ACCESSIBILITY, ...JSON.parse(result.accessibility_settings) };
  } catch (err) {
    console.error('Failed to parse accessibility_settings, using defaults:', err);
  }

  try {
    upload = { ...DEFAULT_UPLOAD, ...JSON.parse(result.upload_defaults) };
  } catch (err) {
    console.error('Failed to parse upload_defaults, using defaults:', err);
  }

  return {
    theme: (result.theme || 'auto') as UserSettingsResponse['theme'],
    language: (result.language || 'en') as UserSettingsResponse['language'],
    accessibility,
    upload,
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
  };

  // Serialize JSON columns
  const accessibilityJson = JSON.stringify(merged.accessibility);
  const uploadJson = JSON.stringify(merged.upload);

  // Upsert query
  const stmt = db.prepare(
    `INSERT INTO user_settings (owner, theme, language, accessibility_settings, upload_defaults, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (owner) DO UPDATE SET
       theme = excluded.theme,
       language = excluded.language,
       accessibility_settings = excluded.accessibility_settings,
       upload_defaults = excluded.upload_defaults,
       updated_at = excluded.updated_at`
  );

  await stmt
    .bind(owner, merged.theme, merged.language, accessibilityJson, uploadJson, now, now)
    .run();

  return merged;
}
