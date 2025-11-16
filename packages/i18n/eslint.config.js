import baseConfig from '@pixflare/tooling/eslint/base';

export default [
  ...baseConfig,
  {
    ignores: ['src/paraglide/**', 'scripts/**'],
  },
];
