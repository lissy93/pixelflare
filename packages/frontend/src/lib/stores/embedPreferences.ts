/**
 * Embed code preferences store
 * Persists user's URL format and host preferences to localStorage
 */

import { browser } from '$app/environment';

const STORAGE_KEY = 'pixflare_embed_preferences';

export interface EmbedPreferences {
  urlFormat: 'full' | 'short';
  useCustomDomain: boolean;
}

const defaultPreferences: EmbedPreferences = {
  urlFormat: 'full',
  useCustomDomain: false,
};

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
