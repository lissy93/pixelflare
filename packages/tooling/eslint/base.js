/**
 * Base ESLint configuration for TypeScript packages
 * Used by: api, shared, config, database, i18n
 */

import js from '@eslint/js';
import ts from 'typescript-eslint';
import globals from 'globals';
import security from 'eslint-plugin-security';
import importPlugin from 'eslint-plugin-import-x';

export default ts.config(
  // Base recommended rules
  js.configs.recommended,
  ...ts.configs.recommended,
  security.configs.recommended,
  importPlugin.flatConfigs.recommended,
  importPlugin.flatConfigs.typescript,

  // Global configuration
  {
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.es2021,
      },
      parserOptions: {
        projectService: true,
      },
    },
  },

  // Custom rules - balanced strictness
  {
    rules: {
      // TypeScript - Basic
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/explicit-module-boundary-types': 'off',

      // TypeScript - Type-Aware Rules (require type checking)
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/require-await': 'warn',
      '@typescript-eslint/no-unnecessary-type-assertion': 'warn',

      // Security - Fine-tuned from plugin defaults
      'security/detect-object-injection': 'warn',
      'security/detect-non-literal-regexp': 'warn',
      'security/detect-unsafe-regex': 'error',

      // Import Management
      'import-x/order': [
        'warn',
        {
          groups: [
            'builtin', // Node.js built-in modules
            'external', // External packages
            'internal', // Internal workspace packages
            'parent', // Parent directory imports
            'sibling', // Sibling directory imports
            'index', // Index imports
          ],
          pathGroups: [
            { pattern: '@pixflare/**', group: 'internal', position: 'before' },
            { pattern: '@/**', group: 'internal', position: 'after' },
          ],
          pathGroupsExcludedImportTypes: ['builtin'],
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
          'newlines-between': 'never',
        },
      ],
      'import-x/no-unused-modules': 'off', // Can be too noisy in dev
      'import-x/no-duplicates': 'error',
      'import-x/no-unresolved': 'off', // TypeScript handles this

      // General
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },

  // Ignore patterns
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/.wrangler/**',
      '**/node_modules/**',
      '**/coverage/**',
      '**/*.config.js',
      '**/*.config.ts',
      '**/.prettierrc.js',
    ],
  }
);
