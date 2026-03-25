/**
 * Centralized Settings Store
 * Manages user settings with dual persistence (localStorage + database)
 * - localStorage: Instant application (theme/language)
 * - Database: Cross-device persistence via API
 */

import { browser } from '$app/environment';
import type {
  UserSettingsResponse,
  AccessibilitySettings,
  UploadDefaults,
} from '@pixflare/shared/types';
import { getUserSettings, updateUserSettings } from '$lib/api/client';
import { getUploadDefaults, getAccessibilitySettings } from '$lib/utils/userSettings';
import { themeStore, type Theme } from './theme.svelte';
import { type Locale } from './language.svelte';
import { switchLanguage, getCurrentLanguage } from '$lib/utils/language';
import { handleWarn } from '$lib/utils/errors';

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

function createSettingsStore() {
  let isLoaded = $state(false);
  let isSaving = $state(false);
  let saveError = $state<string | null>(null);

  // Settings state
  let theme = $state<Theme>(themeStore.current);
  let language = $state<Locale>(getCurrentLanguage());
  let accessibility = $state<AccessibilitySettings>(DEFAULT_ACCESSIBILITY);
  let upload = $state<UploadDefaults>(DEFAULT_UPLOAD);

  // Debounce timer for auto-save
  let saveTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingSave: Partial<UserSettingsResponse> | null = null;

  /**
   * Load settings from API (non-blocking, background)
   */
  async function load() {
    if (!browser) return;

    try {
      const settings = await getUserSettings();

      // Update reactive state
      theme = settings.theme as Theme;
      language = settings.language as Locale;
      accessibility = settings.accessibility;
      upload = settings.upload;

      // Apply theme and language from API (sync with stores)
      themeStore.set(theme);
      switchLanguage(language);

      isLoaded = true;
      saveError = null;
    } catch (err) {
      handleWarn(err, { operation: 'load settings from API', component: 'settingsStore' });

      // Fallback to localStorage
      const localA11y = getAccessibilitySettings();
      const localUpload = getUploadDefaults();

      accessibility = localA11y;
      upload = localUpload as UploadDefaults;

      isLoaded = true;
      saveError = 'Failed to load from server';
    }
  }

  /**
   * Save settings to API (debounced)
   */
  function scheduleSave(partial: Partial<UserSettingsResponse>) {
    if (!browser) return;

    // Track pending changes
    pendingSave = { ...pendingSave, ...partial };

    // Clear existing timer
    if (saveTimer) {
      clearTimeout(saveTimer);
    }

    // Schedule new save with 500ms debounce
    saveTimer = setTimeout(async () => {
      await flushSave();
    }, 500);
  }

  /**
   * Immediately flush pending save (for beforeunload)
   */
  async function flushSave() {
    if (!pendingSave) return;

    const toSave = pendingSave;
    pendingSave = null;
    saveTimer = null;

    try {
      isSaving = true;
      saveError = null;

      await updateUserSettings(toSave);

      isSaving = false;
    } catch (err) {
      handleWarn(err, {
        operation: 'save settings to API',
        component: 'settingsStore',
        toast: 'Failed to save settings to server. Changes are saved locally.',
      });
      isSaving = false;
      saveError = 'Failed to save';
    }
  }

  // Flush pending saves before page unload
  if (browser) {
    window.addEventListener('beforeunload', () => {
      if (pendingSave) {
        // Use navigator.sendBeacon for reliable data transmission during unload
        const blob = new Blob([JSON.stringify(pendingSave)], { type: 'application/json' });
        navigator.sendBeacon('/v1/settings', blob);
      }
    });
  }

  /**
   * Update theme (localStorage + API)
   */
  function updateTheme(newTheme: Theme) {
    theme = newTheme;
    themeStore.set(newTheme); // Update localStorage immediately
    scheduleSave({ theme: newTheme });
  }

  /**
   * Update language (localStorage + API)
   */
  function updateLanguage(newLanguage: Locale) {
    language = newLanguage;
    switchLanguage(newLanguage); // Update localStorage immediately
    scheduleSave({ language: newLanguage });
  }

  /**
   * Update single accessibility setting
   */
  function updateAccessibility(key: keyof AccessibilitySettings, value: boolean) {
    accessibility = { ...accessibility, [key]: value };
    scheduleSave({ accessibility });
  }

  /**
   * Update upload defaults (partial)
   */
  function updateUpload(partial: Partial<UploadDefaults>) {
    upload = { ...upload, ...partial };
    scheduleSave({ upload });
  }

  return {
    // State
    get isLoaded() {
      return isLoaded;
    },
    get isSaving() {
      return isSaving;
    },
    get saveError() {
      return saveError;
    },
    get theme() {
      return theme;
    },
    get language() {
      return language;
    },
    get accessibility() {
      return accessibility;
    },
    get upload() {
      return upload;
    },

    // Actions
    load,
    updateTheme,
    updateLanguage,
    updateAccessibility,
    updateUpload,
  };
}

export const settingsStore = createSettingsStore();
