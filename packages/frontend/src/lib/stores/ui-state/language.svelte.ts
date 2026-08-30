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
import * as m from '@pixflare/i18n/messages';
import { handleError } from '$lib/utils/errors';

// Re-export types and messages
export type { Locale, LanguageConfig };
export { m };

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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MessageFn = (inputs?: any, options?: any) => string;

/**
 * Creates a reactive translation that updates when language changes
 * Use this in $derived.by() blocks for reactive translations
 *
 * @example
 * const title = $derived.by(() => t(m.settings_title));
 * const message = $derived.by(() => t(m.toast_upload_success, { count: 5 }));
 */
export function t(messageFn: MessageFn, params?: Record<string, unknown>): string {
  // Access currentLocale to create reactive dependency
  const _locale = languageStore.currentLocale;
  void _locale;
  if (!messageFn) {
    // This shouldn't ever happen.
    // But very occasionally during development, the Paraglide language server walks into a wall
    // which causes the messageFn to be missing, and when that happens, everything breaks
    // If this happens, just restart the dev server, and everything will be gucci again
    handleError(
      'Failed to initialize translation content. ' +
        'The i18n package likely was not compiled, try rebuilding/restarting the server.',
      { operation: 't', component: 'language.svelte.ts' }
    );
    return '■';
  }
  return messageFn(params);
}
