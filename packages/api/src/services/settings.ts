/**
 * User Settings Service
 * Handles user preferences for appearance, accessibility, and upload defaults
 */

import { userSettings } from '@database';
import { eq } from 'drizzle-orm';
import { MAX_SAVED_VARIANTS } from '@pixflare/config';
import type {
  UserSettingsResponse,
  AccessibilitySettings,
  UploadDefaults,
  SavedCustomVariant,
} from '@pixflare/shared/types';
import { generateRandomId } from '@/lib/crypto';
import type { Database } from '@/lib/db';
import { ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';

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

function safeJsonParse<T>(json: string, fallback: T, label: string, owner: string): T {
  try {
    return { ...fallback, ...JSON.parse(json) };
  } catch (err) {
    logger.error(`Failed to parse ${label}, using defaults`, err, { owner });
    return fallback;
  }
}

function parseRow(row: typeof userSettings.$inferSelect, owner: string): UserSettingsResponse {
  let embedEnabledFormats: string[] = ['url', 'markdown', 'html', 'bbcode'];
  let savedCustomVariants: SavedCustomVariant[] = [];

  try {
    embedEnabledFormats = JSON.parse(row.embed_enabled_formats);
  } catch (err) {
    logger.error('Failed to parse embed_enabled_formats, using defaults', err, { owner });
  }
  try {
    savedCustomVariants = JSON.parse(row.saved_custom_variants);
  } catch (err) {
    logger.error('Failed to parse saved_custom_variants, using defaults', err, { owner });
  }

  return {
    theme: (row.theme || 'auto') as UserSettingsResponse['theme'],
    language: (row.language || 'en') as UserSettingsResponse['language'],
    accessibility: safeJsonParse(
      row.accessibility_settings,
      DEFAULT_ACCESSIBILITY,
      'accessibility_settings',
      owner
    ),
    upload: safeJsonParse(row.upload_defaults, DEFAULT_UPLOAD, 'upload_defaults', owner),
    image_view_mode: (row.image_view_mode || 'regular') as UserSettingsResponse['image_view_mode'],
    embed_url_format: (row.embed_url_format || 'full') as UserSettingsResponse['embed_url_format'],
    embed_use_custom_domain: Boolean(row.embed_use_custom_domain),
    embed_enabled_formats: embedEnabledFormats,
    saved_custom_variants: savedCustomVariants,
  };
}

const DEFAULT_SETTINGS: UserSettingsResponse = {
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

/**
 * Get user settings with fallback to defaults
 */
export async function getUserSettings(db: Database, owner: string): Promise<UserSettingsResponse> {
  const row = await db.select().from(userSettings).where(eq(userSettings.owner, owner)).get();

  if (!row) return DEFAULT_SETTINGS;

  return parseRow(row, owner);
}

/**
 * Upsert user settings (insert or update)
 */
export async function upsertUserSettings(
  db: Database,
  owner: string,
  settings: Partial<UserSettingsResponse>
): Promise<UserSettingsResponse> {
  const now = new Date().toISOString();
  const existing = await getUserSettings(db, owner);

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

  const values = {
    owner,
    theme: merged.theme,
    language: merged.language,
    accessibility_settings: JSON.stringify(merged.accessibility),
    upload_defaults: JSON.stringify(merged.upload),
    image_view_mode: merged.image_view_mode,
    embed_url_format: merged.embed_url_format,
    embed_use_custom_domain: merged.embed_use_custom_domain ? 1 : 0,
    embed_enabled_formats: JSON.stringify(merged.embed_enabled_formats),
    saved_custom_variants: JSON.stringify(merged.saved_custom_variants),
    created_at: now,
    updated_at: now,
  };

  await db
    .insert(userSettings)
    .values(values)
    .onConflictDoUpdate({
      target: userSettings.owner,
      set: {
        theme: values.theme,
        language: values.language,
        accessibility_settings: values.accessibility_settings,
        upload_defaults: values.upload_defaults,
        image_view_mode: values.image_view_mode,
        embed_url_format: values.embed_url_format,
        embed_use_custom_domain: values.embed_use_custom_domain,
        embed_enabled_formats: values.embed_enabled_formats,
        saved_custom_variants: values.saved_custom_variants,
        updated_at: values.updated_at,
      },
    });

  return merged;
}

/**
 * Add a new saved custom variant
 */
export async function addSavedVariant(
  db: Database,
  owner: string,
  variantData: { name: string; params: Record<string, string | number | Record<string, number>> }
): Promise<UserSettingsResponse> {
  const existing = await getUserSettings(db, owner);

  if (existing.saved_custom_variants.length >= MAX_SAVED_VARIANTS) {
    throw new ValidationError(`Maximum ${MAX_SAVED_VARIANTS} saved variants allowed`);
  }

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

  return updateSavedVariants(db, owner, [...existing.saved_custom_variants, newVariant]);
}

/**
 * Delete a saved custom variant
 */
export async function deleteSavedVariant(
  db: Database,
  owner: string,
  variantId: string
): Promise<UserSettingsResponse> {
  const existing = await getUserSettings(db, owner);
  const updatedVariants = existing.saved_custom_variants.filter((v) => v.id !== variantId);

  if (updatedVariants.length === existing.saved_custom_variants.length) {
    throw new ValidationError('Variant not found');
  }

  return updateSavedVariants(db, owner, updatedVariants);
}

/**
 * Update a saved custom variant's name
 */
export async function updateSavedVariantName(
  db: Database,
  owner: string,
  variantId: string,
  newName: string
): Promise<UserSettingsResponse> {
  const existing = await getUserSettings(db, owner);

  const nameExists = existing.saved_custom_variants.some(
    (v) => v.id !== variantId && v.name.toLowerCase() === newName.toLowerCase()
  );
  if (nameExists) {
    throw new ValidationError('A variant with this name already exists');
  }

  const updatedVariants = existing.saved_custom_variants.map((v) =>
    v.id === variantId ? { ...v, name: newName, updated_at: new Date().toISOString() } : v
  );

  return updateSavedVariants(db, owner, updatedVariants);
}

async function updateSavedVariants(
  db: Database,
  owner: string,
  variants: SavedCustomVariant[]
): Promise<UserSettingsResponse> {
  await db
    .update(userSettings)
    .set({
      saved_custom_variants: JSON.stringify(variants),
      updated_at: new Date().toISOString(),
    })
    .where(eq(userSettings.owner, owner))
    .run();

  return getUserSettings(db, owner);
}
