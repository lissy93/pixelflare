/**
 * Embed code preferences store
 * Syncs with user settings API and caches in localStorage
 */

import { browser } from '$app/environment';
import { getUserSettings, updateUserSettings } from '$lib/api/client';
import type { UrlFormat } from '@pixflare/shared/types';
import { handleWarn } from '$lib/utils/errors';

const STORAGE_KEY = 'pixflare_embed_preferences';
const FORMATS_KEY = 'pixflare_embed_formats';

export interface EmbedPreferences {
  urlFormat: UrlFormat;
  useCustomDomain: boolean;
}

const defaultPreferences: EmbedPreferences = {
  urlFormat: 'full',
  useCustomDomain: false,
};

const defaultEnabledFormats: string[] = ['url', 'markdown', 'html', 'bbcode'];

/**
 * Get embed preferences from localStorage cache
 * For initial/sync values, use loadEmbedPreferencesFromApi()
 */
export function getEmbedPreferences(): EmbedPreferences {
  if (!browser) return defaultPreferences;

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return defaultPreferences;

    const parsed = JSON.parse(stored);
    return {
      urlFormat: parsed.urlFormat === 'short' ? 'short' : 'full',
      useCustomDomain: Boolean(parsed.useCustomDomain),
    };
  } catch {
    return defaultPreferences;
  }
}

/**
 * Load preferences from API and cache to localStorage
 */
export async function loadEmbedPreferencesFromApi(): Promise<EmbedPreferences> {
  if (!browser) return defaultPreferences;

  try {
    const settings = await getUserSettings();
    const prefs: EmbedPreferences = {
      urlFormat: settings.embed_url_format,
      useCustomDomain: settings.embed_use_custom_domain,
    };

    // Cache to localStorage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    localStorage.setItem(FORMATS_KEY, JSON.stringify(settings.embed_enabled_formats));

    return prefs;
  } catch (err) {
    handleWarn(err, { operation: 'Load embed preferences', component: 'embedPreferences' });
    return getEmbedPreferences();
  }
}

/**
 * Update embed preferences in API and localStorage
 */
export function setEmbedPreferences(preferences: Partial<EmbedPreferences>): void {
  if (!browser) return;

  try {
    const current = getEmbedPreferences();
    const updated = { ...current, ...preferences };

    // Update localStorage immediately for fast UI updates
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    // Sync to API in background
    updateUserSettings({
      embed_url_format: updated.urlFormat,
      embed_use_custom_domain: updated.useCustomDomain,
    }).catch((err) => {
      handleWarn(err, { operation: 'Sync embed preferences', component: 'embedPreferences' });
    });
  } catch {
    // Silently fail if localStorage is unavailable
  }
}

export function getEnabledEmbedFormats(): string[] {
  if (!browser) return defaultEnabledFormats;

  try {
    const stored = localStorage.getItem(FORMATS_KEY);
    if (!stored) return defaultEnabledFormats;

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : defaultEnabledFormats;
  } catch {
    return defaultEnabledFormats;
  }
}

/**
 * Update enabled embed formats in API and localStorage
 */
export function setEnabledEmbedFormats(formats: string[]): void {
  if (!browser) return;

  try {
    // Update localStorage immediately
    localStorage.setItem(FORMATS_KEY, JSON.stringify(formats));

    // Sync to API in background
    updateUserSettings({
      embed_enabled_formats: formats,
    }).catch((err) => {
      handleWarn(err, { operation: 'Sync embed formats', component: 'embedPreferences' });
    });
  } catch {
    // Silently fail if localStorage is unavailable
  }
}
