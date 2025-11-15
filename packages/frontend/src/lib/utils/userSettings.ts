/**
 * User settings storage utility
 * Handles localStorage with safe fallbacks for SSR and errors
 */

import type { LicenseKey } from '@pixflare/config';
import type { VisibilityKey } from '$lib/constants/visibility';
import type { ExpirationKey } from '$lib/constants/expiration';

const STORAGE_PREFIX = 'pixflare:';

// Storage keys
const KEYS = {
  // Appearance
  LANGUAGE: `${STORAGE_PREFIX}language`,
  IMAGE_VIEW_MODE: `${STORAGE_PREFIX}imageViewMode`,

  // Upload defaults
  UPLOAD_LICENSE: `${STORAGE_PREFIX}upload:license`,
  UPLOAD_ALBUM: `${STORAGE_PREFIX}upload:album`,
  UPLOAD_STRIP_METADATA: `${STORAGE_PREFIX}upload:stripMetadata`,
  UPLOAD_PRESERVE_EXTENSION: `${STORAGE_PREFIX}upload:preserveExtension`,
  UPLOAD_VISIBILITY: `${STORAGE_PREFIX}upload:visibility`,
  UPLOAD_EXPIRATION: `${STORAGE_PREFIX}upload:expiration`,
} as const;

// Types
export type Language = 'en'; // Placeholder for now
export type ViewMode = 'regular' | 'expanded';

export interface UploadDefaults {
  license?: LicenseKey;
  album?: string;
  stripMetadata: boolean;
  preserveExtension: boolean;
  visibility: VisibilityKey;
  expiration?: ExpirationKey;
}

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
    console.warn(`Failed to read from localStorage (${key}):`, err);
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
    console.warn(`Failed to write to localStorage (${key}):`, err);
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
    console.warn(`Failed to remove from localStorage (${key}):`, err);
  }
}

// ============================================================================
// Appearance Settings
// ============================================================================

export function getLanguage(): Language | null {
  const saved = getItem(KEYS.LANGUAGE);
  if (saved === 'en') {
    return saved;
  }
  return null;
}

export function setLanguage(language: Language): void {
  setItem(KEYS.LANGUAGE, language);
}

export function getImageViewMode(): ViewMode | null {
  const saved = getItem(KEYS.IMAGE_VIEW_MODE);
  if (saved === 'regular' || saved === 'expanded') {
    return saved;
  }
  return null;
}

export function setImageViewMode(mode: ViewMode): void {
  setItem(KEYS.IMAGE_VIEW_MODE, mode);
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

  return {
    license: (license as LicenseKey) || undefined,
    album: album || undefined,
    stripMetadata: stripMetadata !== null ? stripMetadata === 'true' : true, // Default true
    preserveExtension: preserveExtension !== null ? preserveExtension === 'true' : true, // Default true
    visibility: (visibility as VisibilityKey) || 'public',
    expiration: (expiration as ExpirationKey) || undefined,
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
}

export function clearUploadDefaults(): void {
  removeItem(KEYS.UPLOAD_LICENSE);
  removeItem(KEYS.UPLOAD_ALBUM);
  removeItem(KEYS.UPLOAD_STRIP_METADATA);
  removeItem(KEYS.UPLOAD_PRESERVE_EXTENSION);
  removeItem(KEYS.UPLOAD_VISIBILITY);
  removeItem(KEYS.UPLOAD_EXPIRATION);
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
    console.warn('Failed to clear all settings:', err);
  }
}
