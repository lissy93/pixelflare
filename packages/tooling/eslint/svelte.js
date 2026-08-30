/**
 * ESLint configuration for Svelte packages
 * Extends base config with Svelte-specific rules
 * Used by: frontend
 */

import js from '@eslint/js';
import ts from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default ts.config(
  // Base recommended rules
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs['flat/recommended'],

  // Global configuration
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2021,
      },
    },
  },

  // Svelte file configuration
  {
    files: ['**/*.svelte', '**/*.svelte.js', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: {
        parser: ts.parser,
        extraFileExtensions: ['.svelte'],
        svelteFeatures: {
          experimentalGenerics: true,
        },
      },
    },
    rules: {
      // Disable prefer-const for Svelte files due to Svelte 5 $bindable() rune pattern
      // $bindable() requires let declarations, not const
      'prefer-const': 'off',
    },
  },

  // Custom rules - balanced strictness
  {
    rules: {
      // TypeScript
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/explicit-module-boundary-types': 'off',

      // Svelte - balanced warnings
      'svelte/no-at-html-tags': 'warn',
      'svelte/valid-compile': [
        'error',
        {
          ignoreWarnings: true, // Don't treat compiler warnings as errors
        },
      ],
      'svelte/no-unused-svelte-ignore': 'warn',

      // New in eslint-plugin-svelte 3, warn until the existing violations are cleared
      'svelte/no-navigation-without-resolve': 'warn',
      'svelte/require-each-key': 'warn',
      'svelte/prefer-svelte-reactivity': 'warn',
      'svelte/prefer-writable-derived': 'warn',
      'svelte/no-useless-children-snippet': 'warn',

      // General
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },

  // Ignore patterns
  {
    ignores: [
      '**/.svelte-kit/**',
      '**/build/**',
      '**/dist/**',
      '**/node_modules/**',
      '**/*.config.js',
      '**/*.config.ts',
      '**/vite.config.ts.timestamp-*',
    ],
  }
);
