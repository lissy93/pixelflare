/**
 * Theme Store - Dark/Light mode management
 */

import { browser } from '$app/environment';

type Theme = 'light' | 'dark';

function createThemeStore() {
  let theme = $state<Theme>('light');

  // Initialize theme from localStorage or system preference
  if (browser) {
    const stored = localStorage.getItem('theme') as Theme | null;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    theme = stored || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem('theme')) {
        theme = e.matches ? 'dark' : 'light';
        applyTheme(theme);
      }
    });
  }

  function applyTheme(newTheme: Theme) {
    if (browser) {
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }

  return {
    get current() {
      return theme;
    },
    toggle() {
      theme = theme === 'light' ? 'dark' : 'light';
      applyTheme(theme);
      if (browser) {
        localStorage.setItem('theme', theme);
      }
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

export const themeStore = createThemeStore();
