/**
 * Language Store - Manages reactive language state for the frontend
 * Re-exports language utilities from @pixflare/i18n
 */

import {
  LANGUAGES as I18N_LANGUAGES,
  BASE_LOCALE,
  getLanguage,
  isLanguageSupported as i18nIsLanguageSupported,
  getFlagUrl as i18nGetFlagUrl,
  type Locale,
  type LanguageConfig,
} from '@pixflare/i18n';
import { getLocale } from '@pixflare/i18n/runtime';

// Re-export types
export type { Locale, LanguageConfig };

/**
 * Reactive language store for Svelte components
 */
class LanguageStore {
  currentLocale = $state<Locale>(BASE_LOCALE);

  constructor() {
    if (typeof window !== 'undefined') {
      this.currentLocale = getLocale() as Locale;
    }
  }

  setCurrentLocale(locale: Locale) {
    this.currentLocale = locale;
  }

  getCurrentLocale(): Locale {
    return this.currentLocale;
  }
}

export const languageStore = new LanguageStore();

// Re-export from @pixflare/i18n for convenience
export const LANGUAGES = I18N_LANGUAGES;
export const DEFAULT_LANGUAGE = BASE_LOCALE;
export const isLanguageSupported = i18nIsLanguageSupported;
export const getFlagUrl = i18nGetFlagUrl;
export const getLanguageMetadata = getLanguage;

/**
 * Get all language metadata as an array
 */
export function getAllLanguages(): LanguageConfig[] {
  return [...LANGUAGES];
}
