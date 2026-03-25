/**
 * User settings storage utility
 * Syncs with user settings API and caches in localStorage
 */

import type {
  AccessibilitySettings,
  UploadDefaults,
  LicenseKey,
  ExpirationKey,
  VisibilityKey,
  ViewMode,
} from '@pixflare/shared/types';
import { getUserSettings, updateUserSettings } from '$lib/api/client';
import { handleWarn } from '$lib/utils/errors';

export type { AccessibilitySettings, UploadDefaults, ViewMode };

const STORAGE_PREFIX = 'pixflare:';

// Storage keys
const KEYS = {
  // Appearance
  IMAGE_VIEW_MODE: `${STORAGE_PREFIX}imageViewMode`,

  // Upload defaults
  UPLOAD_LICENSE: `${STORAGE_PREFIX}upload:license`,
  UPLOAD_ALBUM: `${STORAGE_PREFIX}upload:album`,
  UPLOAD_STRIP_METADATA: `${STORAGE_PREFIX}upload:stripMetadata`,
  UPLOAD_PRESERVE_EXTENSION: `${STORAGE_PREFIX}upload:preserveExtension`,
  UPLOAD_VISIBILITY: `${STORAGE_PREFIX}upload:visibility`,
  UPLOAD_EXPIRATION: `${STORAGE_PREFIX}upload:expiration`,
  UPLOAD_EMBED_LICENSE: `${STORAGE_PREFIX}upload:embedLicense`,

  // Accessibility
  A11Y_REDUCE_MOTION: `${STORAGE_PREFIX}a11y:reduceMotion`,
  A11Y_HIGH_CONTRAST: `${STORAGE_PREFIX}a11y:highContrast`,
  A11Y_LARGE_TEXT: `${STORAGE_PREFIX}a11y:largeText`,
  A11Y_DYSLEXIA_FONT: `${STORAGE_PREFIX}a11y:dyslexiaFont`,
  A11Y_UNDERLINE_LINKS: `${STORAGE_PREFIX}a11y:underlineLinks`,
  A11Y_ENHANCED_FOCUS: `${STORAGE_PREFIX}a11y:enhancedFocus`,
  A11Y_REDUCED_TRANSPARENCY: `${STORAGE_PREFIX}a11y:reducedTransparency`,
  A11Y_TOUCH_TARGETS: `${STORAGE_PREFIX}a11y:touchTargets`,
} as const;

/**
 * Check if localStorage is available
 */
function isLocalStorageAvailable(): boolean {
  if (typeof window === 'undefined') return false;

  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safe get from localStorage
 */
function getItem(key: string): string | null {
  if (!isLocalStorageAvailable()) return null;

  try {
    return localStorage.getItem(key);
  } catch (err) {
    handleWarn(err, { operation: 'Read localStorage', component: 'userSettings' });
    return null;
  }
}

/**
 * Safe set to localStorage
 */
function setItem(key: string, value: string): void {
  if (!isLocalStorageAvailable()) return;

  try {
    localStorage.setItem(key, value);
  } catch (err) {
    handleWarn(err, { operation: 'Write localStorage', component: 'userSettings' });
  }
}

/**
 * Safe remove from localStorage
 */
function removeItem(key: string): void {
  if (!isLocalStorageAvailable()) return;

  try {
    localStorage.removeItem(key);
  } catch (err) {
    handleWarn(err, { operation: 'Remove localStorage', component: 'userSettings' });
  }
}

// ============================================================================
// Appearance Settings
// ============================================================================

/**
 * Get image view mode from localStorage cache
 * For initial/sync values, use loadImageViewModeFromApi()
 */
export function getImageViewMode(): ViewMode | null {
  const saved = getItem(KEYS.IMAGE_VIEW_MODE);
  if (saved === 'regular' || saved === 'expanded') {
    return saved;
  }
  return null;
}

/**
 * Load image view mode from API and cache to localStorage
 */
export async function loadImageViewModeFromApi(): Promise<ViewMode> {
  if (typeof window === 'undefined') return 'regular';

  try {
    const settings = await getUserSettings();
    setItem(KEYS.IMAGE_VIEW_MODE, settings.image_view_mode);
    return settings.image_view_mode;
  } catch (err) {
    handleWarn(err, { operation: 'Load image view mode', component: 'userSettings' });
    return getImageViewMode() || 'regular';
  }
}

/**
 * Update image view mode in API and localStorage
 */
export function setImageViewMode(mode: ViewMode): void {
  // Update localStorage immediately for fast UI updates
  setItem(KEYS.IMAGE_VIEW_MODE, mode);

  // Sync to API in background
  updateUserSettings({
    image_view_mode: mode,
  }).catch((err) => {
    handleWarn(err, { operation: 'Sync image view mode', component: 'userSettings' });
  });
}

// ============================================================================
// Upload Defaults
// ============================================================================

export function getUploadDefaults(): UploadDefaults {
  const license = getItem(KEYS.UPLOAD_LICENSE);
  const album = getItem(KEYS.UPLOAD_ALBUM);
  const visibility = getItem(KEYS.UPLOAD_VISIBILITY);
  const expiration = getItem(KEYS.UPLOAD_EXPIRATION);
  const stripMetadata = getItem(KEYS.UPLOAD_STRIP_METADATA);
  const preserveExtension = getItem(KEYS.UPLOAD_PRESERVE_EXTENSION);
  const embedLicense = getItem(KEYS.UPLOAD_EMBED_LICENSE);

  return {
    license: (license as LicenseKey) || undefined,
    album: album || undefined,
    stripMetadata: stripMetadata !== null ? stripMetadata === 'true' : true, // Default true
    preserveExtension: preserveExtension !== null ? preserveExtension === 'true' : true, // Default true
    visibility: (visibility as VisibilityKey) || 'unlisted',
    expiration: (expiration as ExpirationKey) || undefined,
    embedLicense: embedLicense !== null ? embedLicense === 'true' : false,
  };
}

export function setUploadDefaults(defaults: Partial<UploadDefaults>): void {
  if (defaults.license !== undefined) {
    if (defaults.license) {
      setItem(KEYS.UPLOAD_LICENSE, defaults.license);
    } else {
      removeItem(KEYS.UPLOAD_LICENSE);
    }
  }

  if (defaults.album !== undefined) {
    if (defaults.album) {
      setItem(KEYS.UPLOAD_ALBUM, defaults.album);
    } else {
      removeItem(KEYS.UPLOAD_ALBUM);
    }
  }

  if (defaults.stripMetadata !== undefined) {
    setItem(KEYS.UPLOAD_STRIP_METADATA, String(defaults.stripMetadata));
  }

  if (defaults.preserveExtension !== undefined) {
    setItem(KEYS.UPLOAD_PRESERVE_EXTENSION, String(defaults.preserveExtension));
  }

  if (defaults.visibility !== undefined) {
    setItem(KEYS.UPLOAD_VISIBILITY, defaults.visibility);
  }

  if (defaults.expiration !== undefined) {
    if (defaults.expiration) {
      setItem(KEYS.UPLOAD_EXPIRATION, defaults.expiration);
    } else {
      removeItem(KEYS.UPLOAD_EXPIRATION);
    }
  }

  if (defaults.embedLicense !== undefined) {
    setItem(KEYS.UPLOAD_EMBED_LICENSE, String(defaults.embedLicense));
  }
}

export function clearUploadDefaults(): void {
  removeItem(KEYS.UPLOAD_LICENSE);
  removeItem(KEYS.UPLOAD_ALBUM);
  removeItem(KEYS.UPLOAD_STRIP_METADATA);
  removeItem(KEYS.UPLOAD_PRESERVE_EXTENSION);
  removeItem(KEYS.UPLOAD_VISIBILITY);
  removeItem(KEYS.UPLOAD_EXPIRATION);
  removeItem(KEYS.UPLOAD_EMBED_LICENSE);
}

// ============================================================================
// Accessibility Settings
// ============================================================================

export function getAccessibilitySettings(): AccessibilitySettings {
  return {
    reduceMotion: getItem(KEYS.A11Y_REDUCE_MOTION) === 'true',
    highContrast: getItem(KEYS.A11Y_HIGH_CONTRAST) === 'true',
    largeText: getItem(KEYS.A11Y_LARGE_TEXT) === 'true',
    dyslexiaFont: getItem(KEYS.A11Y_DYSLEXIA_FONT) === 'true',
    underlineLinks: getItem(KEYS.A11Y_UNDERLINE_LINKS) === 'true',
    enhancedFocus: getItem(KEYS.A11Y_ENHANCED_FOCUS) === 'true',
    reducedTransparency: getItem(KEYS.A11Y_REDUCED_TRANSPARENCY) === 'true',
    touchTargets: getItem(KEYS.A11Y_TOUCH_TARGETS) === 'true',
  };
}

export function setAccessibilitySetting(key: keyof AccessibilitySettings, value: boolean): void {
  const storageKeys: Record<keyof AccessibilitySettings, string> = {
    reduceMotion: KEYS.A11Y_REDUCE_MOTION,
    highContrast: KEYS.A11Y_HIGH_CONTRAST,
    largeText: KEYS.A11Y_LARGE_TEXT,
    dyslexiaFont: KEYS.A11Y_DYSLEXIA_FONT,
    underlineLinks: KEYS.A11Y_UNDERLINE_LINKS,
    enhancedFocus: KEYS.A11Y_ENHANCED_FOCUS,
    reducedTransparency: KEYS.A11Y_REDUCED_TRANSPARENCY,
    touchTargets: KEYS.A11Y_TOUCH_TARGETS,
  };

  setItem(storageKeys[key], String(value));
}

export function clearAccessibilitySettings(): void {
  removeItem(KEYS.A11Y_REDUCE_MOTION);
  removeItem(KEYS.A11Y_HIGH_CONTRAST);
  removeItem(KEYS.A11Y_LARGE_TEXT);
  removeItem(KEYS.A11Y_DYSLEXIA_FONT);
  removeItem(KEYS.A11Y_UNDERLINE_LINKS);
  removeItem(KEYS.A11Y_ENHANCED_FOCUS);
  removeItem(KEYS.A11Y_REDUCED_TRANSPARENCY);
  removeItem(KEYS.A11Y_TOUCH_TARGETS);
}

// ============================================================================
// Clear All Settings
// ============================================================================

export function clearAllSettings(): void {
  if (!isLocalStorageAvailable()) return;

  try {
    // Clear all pixflare settings
    const keys = Object.keys(localStorage);
    for (const key of keys) {
      if (key.startsWith(STORAGE_PREFIX)) {
        localStorage.removeItem(key);
      }
    }
  } catch (err) {
    handleWarn(err, { operation: 'Clear all settings', component: 'userSettings' });
  }
}
