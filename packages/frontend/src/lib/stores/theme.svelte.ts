/**
 * Theme Store - Dark/Light/Auto mode management
 */

import { browser } from '$app/environment';

export type Theme =
  | 'light'
  | 'dark'
  | 'auto'
  | 'dracula'
  | 'night'
  | 'winter'
  | 'synthwave'
  | 'valentine'
  | 'aqua'
  | 'lofi'
  | 'dim'
  | 'pastel'
  | 'business'
  | 'nord'
  | 'sunset'
  | 'fantasy'
  | 'cupcake'
  | 'emerald';

export interface ThemeConfig {
  value: Theme;
  label: string;
  description: string;
  isDark: boolean;
}

function createThemeStore() {
  let theme = $state<Theme>('auto');

  // Initialize theme from localStorage or default to auto
  if (browser) {
    const stored = localStorage.getItem('theme') as Theme | null;
    const initialTheme = stored || 'auto';
    theme = initialTheme;
    applyTheme(initialTheme);

    // Listen for system theme changes when in auto mode
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (theme === 'auto') {
        applyTheme('auto');
      }
    });
  }

  function applyTheme(newTheme: Theme) {
    if (browser) {
      if (newTheme === 'auto') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
      } else {
        // Apply the DaisyUI theme directly
        document.documentElement.setAttribute('data-theme', newTheme);
      }
    }
  }

  return {
    get current() {
      return theme;
    },
    get effective() {
      // Returns 'light' or 'dark' for determining which icon to show
      if (theme === 'auto' && browser) {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      if (theme === 'auto') {
        return 'light';
      }
      // Check if current theme is in the dark themes list
      return darkThemes.includes(theme) ? 'dark' : 'light';
    },
    toggle() {
      // Toggle between light and dark (skip auto)
      const effectiveTheme = this.effective;
      const newTheme = effectiveTheme === 'light' ? 'dark' : 'light';
      this.set(newTheme);
    },
    set(newTheme: Theme) {
      theme = newTheme;
      applyTheme(theme);
      if (browser) {
        localStorage.setItem('theme', newTheme);
      }
    },
  };
}

export const THEME_CONFIGS: ThemeConfig[] = [
  {
    value: 'auto',
    label: 'Auto',
    description: 'Follows system preference',
    isDark: false,
  },
  {
    value: 'light',
    label: 'Light',
    description: 'Classic light theme',
    isDark: false,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Classic dark theme',
    isDark: true,
  },
  {
    value: 'winter',
    label: 'White',
    description: 'Clean minimal white',
    isDark: false,
  },
  {
    value: 'cupcake',
    label: 'Cupcake',
    description: 'Sweet pastel colors',
    isDark: false,
  },
  {
    value: 'emerald',
    label: 'Emerald',
    description: 'Fresh green theme',
    isDark: false,
  },
  {
    value: 'pastel',
    label: 'Pastel',
    description: 'Soft pastel palette',
    isDark: false,
  },
  {
    value: 'valentine',
    label: 'Pink',
    description: 'Romantic pink theme',
    isDark: false,
  },
  {
    value: 'aqua',
    label: 'Blue',
    description: 'Ocean aqua blue',
    isDark: false,
  },
  {
    value: 'lofi',
    label: 'B&W',
    description: 'Minimal black and white',
    isDark: false,
  },
  {
    value: 'fantasy',
    label: 'Fantasy',
    description: 'Magical purple theme',
    isDark: false,
  },
  {
    value: 'nord',
    label: 'Nord',
    description: 'Nordic inspired palette',
    isDark: false,
  },
  {
    value: 'dracula',
    label: 'Dracula',
    description: 'Dark purple theme',
    isDark: true,
  },
  {
    value: 'night',
    label: 'Night',
    description: 'Deep navy blue',
    isDark: true,
  },
  {
    value: 'synthwave',
    label: 'Synth',
    description: 'Retro 80s neon',
    isDark: true,
  },
  {
    value: 'business',
    label: 'Business',
    description: 'Professional dark theme',
    isDark: true,
  },
  {
    value: 'dim',
    label: 'Dim',
    description: 'Dimmed dark gray',
    isDark: true,
  },
  {
    value: 'sunset',
    label: 'Sunset',
    description: 'Warm sunset tones',
    isDark: true,
  },
];

// Determine if a theme is light or dark (for icon display)
const darkThemes: Theme[] = THEME_CONFIGS.filter((t) => t.isDark).map((t) => t.value);

export const themeStore = createThemeStore();
