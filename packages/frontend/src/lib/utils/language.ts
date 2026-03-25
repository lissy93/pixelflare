/**
 * Language Detection & Management Utilities
 * Provides reactive translation helpers that automatically update when language changes
 */

import { getLocale, setLocale } from '@pixflare/i18n/runtime';
import {
  isLanguageSupported,
  DEFAULT_LANGUAGE,
  type Locale,
  languageStore,
} from '$lib/stores/ui-state/language.svelte';
import { handleWarn } from './errors';
import { logger } from './logger';

// Re-export translation utilities from the store (must be in .svelte.ts for reactivity)
export { t, m } from '$lib/stores/ui-state/language.svelte';

const STORAGE_KEY = 'pixflare:language';

/**
 * Safely detect the browser's preferred language
 * @returns The detected language code if supported, otherwise undefined
 */
export function detectBrowserLanguage(): Locale | undefined {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return undefined;
  }

  // Get browser languages in order of preference
  const browserLanguages = navigator.languages || [navigator.language];

  for (const lang of browserLanguages) {
    // Extract base language code (e.g., 'en' from 'en-US')
    const baseCode = lang.split('-')[0].toLowerCase();

    if (isLanguageSupported(baseCode)) {
      return baseCode;
    }

    // Also try the full code (e.g., 'en-US')
    if (isLanguageSupported(lang.toLowerCase())) {
      return lang.toLowerCase() as Locale;
    }
  }

  return undefined;
}

/**
 * Get the saved language preference from localStorage
 * @returns The saved language code if valid, otherwise undefined
 */
export function getSavedLanguage(): Locale | undefined {
  if (typeof localStorage === 'undefined') {
    return undefined;
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && isLanguageSupported(saved)) {
      return saved as Locale;
    }
  } catch (error) {
    handleWarn(error, { operation: 'Read language preference', component: 'language' });
  }

  return undefined;
}

/**
 * Save language preference to localStorage
 * @param code The language code to save
 */
export function saveLanguage(code: Locale): void {
  if (typeof localStorage === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch (error) {
    handleWarn(error, { operation: 'Save language preference', component: 'language' });
  }
}

/**
 * Initialize language on app load
 * Priority: Saved preference → Browser language → Default (English)
 * @returns The determined language code
 */
export function initializeLanguage(): Locale {
  let locale: Locale;

  // 1. Check saved preference
  const saved = getSavedLanguage();
  if (saved) {
    locale = saved;
  } else {
    // 2. Detect browser language
    const detected = detectBrowserLanguage();
    if (detected) {
      locale = detected;
      saveLanguage(detected);
    } else {
      // 3. Fall back to default language
      locale = DEFAULT_LANGUAGE;
    }
  }

  setLocale(locale);
  updateHtmlLang(locale);
  languageStore.setCurrentLocale(locale);
  return locale;
}

/**
 * Switch to a new language
 * @param code The language code to switch to
 */
export function switchLanguage(code: Locale): void {
  if (!isLanguageSupported(code)) {
    logger.warn('Unsupported language code', { code });
    return;
  }

  setLocale(code, { reload: false });
  saveLanguage(code);
  updateHtmlLang(code);
  languageStore.setCurrentLocale(code);
}

/**
 * Get the current language code
 * @returns The current language code
 */
export function getCurrentLanguage(): Locale {
  return getLocale() as Locale;
}

/**
 * Update the HTML lang attribute
 * @param code The language code
 */
function updateHtmlLang(code: string): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = code;
    document.documentElement.setAttribute('data-lang', code);
  }
}

/**
 * Clear saved language preference
 */
export function clearLanguage(): void {
  if (typeof localStorage === 'undefined') {
    return;
  }

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    handleWarn(error, { operation: 'Clear language preference', component: 'language' });
  }
}
