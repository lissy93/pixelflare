/**
 * Embed code preferences store
 * Persists user's URL format and host preferences to localStorage
 */

import { browser } from '$app/environment';

const STORAGE_KEY = 'pixflare_embed_preferences';
const FORMATS_KEY = 'pixflare_embed_formats';

export interface EmbedPreferences {
  urlFormat: 'full' | 'short';
  useCustomDomain: boolean;
}

const defaultPreferences: EmbedPreferences = {
  urlFormat: 'full',
  useCustomDomain: false,
};

const defaultEnabledFormats: string[] = ['url', 'markdown', 'html', 'bbcode'];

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

export function setEmbedPreferences(preferences: Partial<EmbedPreferences>): void {
  if (!browser) return;

  try {
    const current = getEmbedPreferences();
    const updated = { ...current, ...preferences };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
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

export function setEnabledEmbedFormats(formats: string[]): void {
  if (!browser) return;

  try {
    localStorage.setItem(FORMATS_KEY, JSON.stringify(formats));
  } catch {
    // Silently fail if localStorage is unavailable
  }
}
