/**
 * User Settings Service
 * Handles user preferences for appearance, accessibility, and upload defaults
 */

import type { D1Database } from '@cloudflare/workers-types';
import { MAX_SAVED_VARIANTS } from '@pixflare/config';
import type {
  UserSettingsResponse,
  AccessibilitySettings,
  UploadDefaults,
  SavedCustomVariant,
} from '@pixflare/shared/types';
import { generateRandomId } from '@/lib/crypto';
import { ValidationError } from '@/lib/errors';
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
  visibility: 'unlisted',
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
            image_view_mode, embed_url_format, embed_use_custom_domain, embed_enabled_formats,
            saved_custom_variants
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
    saved_custom_variants: string;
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
      saved_custom_variants: [],
    };
  }

  // Parse JSON columns
  let accessibility: AccessibilitySettings = DEFAULT_ACCESSIBILITY;
  let upload: UploadDefaults = DEFAULT_UPLOAD;
  let embedEnabledFormats: string[] = ['url', 'markdown', 'html', 'bbcode'];
  let savedCustomVariants: SavedCustomVariant[] = [];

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

  try {
    savedCustomVariants = JSON.parse(result.saved_custom_variants);
  } catch (err) {
    logger.error('Failed to parse saved_custom_variants, using defaults', err, { owner });
  }

  return {
    theme: (result.theme || 'auto') as UserSettingsResponse['theme'],
    language: (result.language || 'en') as UserSettingsResponse['language'],
    accessibility,
    upload,
    image_view_mode: (result.image_view_mode ||
      'regular') as UserSettingsResponse['image_view_mode'],
    embed_url_format: (result.embed_url_format ||
      'full') as UserSettingsResponse['embed_url_format'],
    embed_use_custom_domain: Boolean(result.embed_use_custom_domain),
    embed_enabled_formats: embedEnabledFormats,
    saved_custom_variants: savedCustomVariants,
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
    saved_custom_variants: settings.saved_custom_variants ?? existing.saved_custom_variants,
  };

  // Serialize JSON columns
  const accessibilityJson = JSON.stringify(merged.accessibility);
  const uploadJson = JSON.stringify(merged.upload);
  const embedEnabledFormatsJson = JSON.stringify(merged.embed_enabled_formats);
  const savedCustomVariantsJson = JSON.stringify(merged.saved_custom_variants);

  // Upsert query
  const stmt = db.prepare(
    `INSERT INTO user_settings (owner, theme, language, accessibility_settings, upload_defaults,
                                 image_view_mode, embed_url_format, embed_use_custom_domain, embed_enabled_formats,
                                 saved_custom_variants, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (owner) DO UPDATE SET
       theme = excluded.theme,
       language = excluded.language,
       accessibility_settings = excluded.accessibility_settings,
       upload_defaults = excluded.upload_defaults,
       image_view_mode = excluded.image_view_mode,
       embed_url_format = excluded.embed_url_format,
       embed_use_custom_domain = excluded.embed_use_custom_domain,
       embed_enabled_formats = excluded.embed_enabled_formats,
       saved_custom_variants = excluded.saved_custom_variants,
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
      savedCustomVariantsJson,
      now,
      now
    )
    .run();

  return merged;
}

/**
 * Add a new saved custom variant
 */
export async function addSavedVariant(
  db: D1Database,
  owner: string,
  variantData: { name: string; params: Record<string, string | number | Record<string, number>> }
): Promise<UserSettingsResponse> {
  const existing = await getUserSettings(db, owner);

  // Check limit
  if (existing.saved_custom_variants.length >= MAX_SAVED_VARIANTS) {
    throw new ValidationError(`Maximum ${MAX_SAVED_VARIANTS} saved variants allowed`);
  }

  // Check for duplicate names
  const nameExists = existing.saved_custom_variants.some(
    (v) => v.name.toLowerCase() === variantData.name.toLowerCase()
  );
  if (nameExists) {
    throw new ValidationError('A variant with this name already exists');
  }

  const now = new Date().toISOString();
  const newVariant: SavedCustomVariant = {
    id: `variant_${generateRandomId(12)}`,
    name: variantData.name,
    params: variantData.params,
    created_at: now,
    updated_at: now,
  };

  const updatedVariants = [...existing.saved_custom_variants, newVariant];

  return await updateSavedVariants(db, owner, updatedVariants);
}

/**
 * Delete a saved custom variant
 */
export async function deleteSavedVariant(
  db: D1Database,
  owner: string,
  variantId: string
): Promise<UserSettingsResponse> {
  const existing = await getUserSettings(db, owner);

  const updatedVariants = existing.saved_custom_variants.filter((v) => v.id !== variantId);

  if (updatedVariants.length === existing.saved_custom_variants.length) {
    throw new ValidationError('Variant not found');
  }

  return await updateSavedVariants(db, owner, updatedVariants);
}

/**
 * Update a saved custom variant's name
 */
export async function updateSavedVariantName(
  db: D1Database,
  owner: string,
  variantId: string,
  newName: string
): Promise<UserSettingsResponse> {
  const existing = await getUserSettings(db, owner);

  // Check for duplicate names (excluding current variant)
  const nameExists = existing.saved_custom_variants.some(
    (v) => v.id !== variantId && v.name.toLowerCase() === newName.toLowerCase()
  );
  if (nameExists) {
    throw new ValidationError('A variant with this name already exists');
  }

  const updatedVariants = existing.saved_custom_variants.map((v) =>
    v.id === variantId ? { ...v, name: newName, updated_at: new Date().toISOString() } : v
  );

  return await updateSavedVariants(db, owner, updatedVariants);
}

/**
 * Helper to update saved_custom_variants column
 */
async function updateSavedVariants(
  db: D1Database,
  owner: string,
  variants: SavedCustomVariant[]
): Promise<UserSettingsResponse> {
  const now = new Date().toISOString();
  const variantsJson = JSON.stringify(variants);

  const stmt = db.prepare(
    `UPDATE user_settings
     SET saved_custom_variants = ?, updated_at = ?
     WHERE owner = ?`
  );

  await stmt.bind(variantsJson, now, owner).run();

  return await getUserSettings(db, owner);
}
