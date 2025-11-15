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
  bgColor: string;
  colors: [string, string, string];
}

function createThemeStore() {
  let theme = $state<Theme>('auto');

  // Initialize theme from localStorage or default to auto
  if (browser) {
    const stored = localStorage.getItem('theme') as Theme | null;
    theme = stored || 'auto';
    applyTheme(theme);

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
    bgColor: '#9ca3af',
    colors: ['#f3f4f6', '#1f2937', '#6b7280'],
  },
  {
    value: 'light',
    label: 'Light',
    description: 'Classic light theme',
    isDark: false,
    bgColor: '#ffffff',
    colors: ['#f3f4f6', '#e5e7eb', '#d1d5db'],
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Classic dark theme',
    isDark: true,
    bgColor: '#1f2937',
    colors: ['#374151', '#4b5563', '#6b7280'],
  },
  {
    value: 'winter',
    label: 'White',
    description: 'Clean minimal white',
    isDark: false,
    bgColor: '#ffffff',
    colors: ['#f0f9ff', '#bae6fd', '#0284c7'],
  },
  {
    value: 'cupcake',
    label: 'Cupcake',
    description: 'Sweet pastel colors',
    isDark: false,
    bgColor: '#fef3f2',
    colors: ['#fce7f3', '#ddd6fe', '#bfdbfe'],
  },
  {
    value: 'emerald',
    label: 'Emerald',
    description: 'Fresh green theme',
    isDark: false,
    bgColor: '#ecfdf5',
    colors: ['#d1fae5', '#6ee7b7', '#059669'],
  },
  {
    value: 'pastel',
    label: 'Pastel',
    description: 'Soft pastel palette',
    isDark: false,
    bgColor: '#fef3c7',
    colors: ['#fce7f3', '#ddd6fe', '#bfdbfe'],
  },
  {
    value: 'valentine',
    label: 'Pink',
    description: 'Romantic pink theme',
    isDark: false,
    bgColor: '#fce7f3',
    colors: ['#fbcfe8', '#f9a8d4', '#ec4899'],
  },
  {
    value: 'aqua',
    label: 'Blue',
    description: 'Ocean aqua blue',
    isDark: false,
    bgColor: '#cffafe',
    colors: ['#a5f3fc', '#22d3ee', '#0891b2'],
  },
  {
    value: 'lofi',
    label: 'B&W',
    description: 'Minimal black and white',
    isDark: false,
    bgColor: '#ffffff',
    colors: ['#f5f5f5', '#a3a3a3', '#262626'],
  },
  {
    value: 'fantasy',
    label: 'Fantasy',
    description: 'Magical purple theme',
    isDark: false,
    bgColor: '#fae8ff',
    colors: ['#f3e8ff', '#c084fc', '#9333ea'],
  },
  {
    value: 'nord',
    label: 'Nord',
    description: 'Nordic inspired palette',
    isDark: false,
    bgColor: '#e0f2fe',
    colors: ['#bae6fd', '#7dd3fc', '#0ea5e9'],
  },
  {
    value: 'dracula',
    label: 'Dracula',
    description: 'Dark purple theme',
    isDark: true,
    bgColor: '#282a36',
    colors: ['#44475a', '#6272a4', '#bd93f9'],
  },
  {
    value: 'night',
    label: 'Night',
    description: 'Deep navy blue',
    isDark: true,
    bgColor: '#0f172a',
    colors: ['#1e293b', '#334155', '#475569'],
  },
  {
    value: 'synthwave',
    label: 'Synth',
    description: 'Retro 80s neon',
    isDark: true,
    bgColor: '#1a103d',
    colors: ['#ff006e', '#fb5607', '#8338ec'],
  },
  {
    value: 'business',
    label: 'Business',
    description: 'Professional dark theme',
    isDark: true,
    bgColor: '#1e293b',
    colors: ['#334155', '#475569', '#64748b'],
  },
  {
    value: 'dim',
    label: 'Dim',
    description: 'Dimmed dark gray',
    isDark: true,
    bgColor: '#1f2937',
    colors: ['#374151', '#4b5563', '#6b7280'],
  },
  {
    value: 'sunset',
    label: 'Sunset',
    description: 'Warm sunset tones',
    isDark: true,
    bgColor: '#1e1b4b',
    colors: ['#ef4444', '#f59e0b', '#8b5cf6'],
  },
];

// Determine if a theme is light or dark (for icon display)
const darkThemes: Theme[] = THEME_CONFIGS.filter((t) => t.isDark).map((t) => t.value);

export const themeStore = createThemeStore();
