/**
 * User preferences storage utility
 * Handles localStorage with safe fallbacks for SSR and errors
 */

const STORAGE_KEYS = {
  IMAGE_VIEW_MODE: 'pixflare:imageViewMode',
} as const;

type ViewMode = 'regular' | 'expanded';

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
 * Get the saved image view mode preference
 */
export function getImageViewMode(): ViewMode | null {
  if (!isLocalStorageAvailable()) return null;

  try {
    const saved = localStorage.getItem(STORAGE_KEYS.IMAGE_VIEW_MODE);
    if (saved === 'regular' || saved === 'expanded') {
      return saved;
    }
    return null;
  } catch (err) {
    console.warn('Failed to read image view mode preference:', err);
    return null;
  }
}

/**
 * Save the image view mode preference
 */
export function setImageViewMode(mode: ViewMode): void {
  if (!isLocalStorageAvailable()) return;

  try {
    localStorage.setItem(STORAGE_KEYS.IMAGE_VIEW_MODE, mode);
  } catch (err) {
    console.warn('Failed to save image view mode preference:', err);
  }
}

/**
 * Clear the image view mode preference
 */
export function clearImageViewMode(): void {
  if (!isLocalStorageAvailable()) return;

  try {
    localStorage.removeItem(STORAGE_KEYS.IMAGE_VIEW_MODE);
  } catch (err) {
    console.warn('Failed to clear image view mode preference:', err);
  }
}
