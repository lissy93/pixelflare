/**
 * Shared Prettier configuration
 * Used across all packages
 */

export default {
  // Indentation
  useTabs: false,
  tabWidth: 2,

  // Quotes and semicolons
  singleQuote: true,
  semi: true,

  // Trailing commas
  trailingComma: 'es5',

  // Line width
  printWidth: 100,

  // Bracket spacing
  bracketSpacing: true,
  bracketSameLine: false,

  // Arrow function parentheses
  arrowParens: 'always',

  // Prose wrap
  proseWrap: 'preserve',

  // End of line
  endOfLine: 'lf',

  // Plugins
  plugins: ['prettier-plugin-svelte'],

  // Svelte-specific overrides
  overrides: [
    {
      files: '*.svelte',
      options: {
        parser: 'svelte',
      },
    },
  ],
};
