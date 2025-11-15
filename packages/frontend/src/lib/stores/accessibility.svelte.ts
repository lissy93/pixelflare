/**
 * Accessibility Store
 * Manages accessibility settings and applies them to the document
 */

import { getAccessibilitySettings, type AccessibilitySettings } from '$lib/utils/userSettings';

class AccessibilityStore {
  settings = $state<AccessibilitySettings>({
    reduceMotion: false,
    highContrast: false,
    largeText: false,
    dyslexiaFont: false,
    underlineLinks: false,
    enhancedFocus: false,
    reducedTransparency: false,
    touchTargets: false,
  });

  /**
   * Initialize accessibility settings from localStorage
   */
  init() {
    if (typeof window === 'undefined') return;

    this.settings = getAccessibilitySettings();
    this.applySettings();
  }

  /**
   * Apply CSS classes to document based on current settings
   */
  applySettings() {
    if (typeof document === 'undefined') return;

    const classList = document.documentElement.classList;

    // Remove all accessibility classes first
    classList.remove(
      'a11y-reduce-motion',
      'a11y-high-contrast',
      'a11y-large-text',
      'a11y-dyslexia-font',
      'a11y-underline-links',
      'a11y-enhanced-focus',
      'a11y-reduced-transparency',
      'a11y-touch-targets'
    );

    // Apply active settings
    if (this.settings.reduceMotion) classList.add('a11y-reduce-motion');
    if (this.settings.highContrast) classList.add('a11y-high-contrast');
    if (this.settings.largeText) classList.add('a11y-large-text');
    if (this.settings.dyslexiaFont) classList.add('a11y-dyslexia-font');
    if (this.settings.underlineLinks) classList.add('a11y-underline-links');
    if (this.settings.enhancedFocus) classList.add('a11y-enhanced-focus');
    if (this.settings.reducedTransparency) classList.add('a11y-reduced-transparency');
    if (this.settings.touchTargets) classList.add('a11y-touch-targets');
  }

  /**
   * Update a specific setting
   */
  update(key: keyof AccessibilitySettings, value: boolean) {
    this.settings[key] = value;
    this.applySettings();
  }
}

export const accessibilityStore = new AccessibilityStore();
