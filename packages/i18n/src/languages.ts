/**
 * Single source of truth for all supported languages
 * Add new languages here to automatically enable them throughout the app
 */

/**
 * All supported languages
 * To add a new language:
 * 1. Add it to this array
 * 2. Create messages/{code}.json with translations
 * 3. Run `pnpm run build` in the i18n package
 */
export const LANGUAGES = [
  {
    code: 'en',
    name: 'English',
    localName: 'English',
    flag: '🇬🇧',
    countryCode: 'gb',
  },
  {
    code: 'es',
    name: 'Spanish',
    localName: 'Español',
    flag: '🇪🇸',
    countryCode: 'es',
  },
  {
    code: 'fr',
    name: 'French',
    localName: 'Français',
    flag: '🇫🇷',
    countryCode: 'fr',
  },
  {
    code: 'zh',
    name: 'Mandarin Chinese',
    localName: '中文',
    flag: '🇨🇳',
    countryCode: 'cn',
  },
  {
    code: 'hi',
    name: 'Hindi',
    localName: 'हिन्दी',
    flag: '🇮🇳',
    countryCode: 'in',
  },
  {
    code: 'ar',
    name: 'Arabic',
    localName: 'العربية',
    flag: '🇸🇦',
    countryCode: 'sa',
  },
  {
    code: 'pt',
    name: 'Portuguese',
    localName: 'Português',
    flag: '🇵🇹',
    countryCode: 'pt',
  },
  {
    code: 'de',
    name: 'German',
    localName: 'Deutsch',
    flag: '🇩🇪',
    countryCode: 'de',
  },
  {
    code: 'id',
    name: 'Indonesian',
    localName: 'Bahasa Indonesia',
    flag: '🇮🇩',
    countryCode: 'id',
  },
  {
    code: 'ru',
    name: 'Russian',
    localName: 'Русский',
    flag: '🇷🇺',
    countryCode: 'ru',
  },
  {
    code: 'ko',
    name: 'Korean',
    localName: '한국어',
    flag: '🇰🇷',
    countryCode: 'kr',
  },
  {
    code: 'it',
    name: 'Italian',
    localName: 'Italiano',
    flag: '🇮🇹',
    countryCode: 'it',
  },
] as const;

export type Locale = (typeof LANGUAGES)[number]['code'];

export type LanguageConfig = (typeof LANGUAGES)[number];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code) as [Locale, ...Locale[]];

export const BASE_LOCALE: Locale = 'en';

/**
 * Get language metadata by code
 */
export function getLanguage(code: Locale): LanguageConfig {
  const lang = LANGUAGES.find((l) => l.code === code);
  if (!lang) throw new Error(`Language not found: ${code}`);
  return lang;
}

/**
 * Check if a language code is supported
 */
export function isLanguageSupported(code: string): code is Locale {
  return LANGUAGES.some((l) => l.code === code);
}

/**
 * Get flag image URL for a language
 */
export function getFlagUrl(code: Locale, size: 20 | 40 | 80 | 160 = 40): string {
  const lang = getLanguage(code);
  return `https://flagcdn.com/w${size}/${lang.countryCode}.png`;
}
