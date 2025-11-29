import baseConfig from '@pixflare/tooling/eslint/base';

export default [
  ...baseConfig,
  {
    ignores: ['schema.js', 'schema.d.ts', 'dist/**', 'drizzle.config.ts'],
  },
];
