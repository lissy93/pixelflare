import baseConfig from '@pixflare/tooling/eslint/base';

export default [
  ...baseConfig,
  {
    files: ['**/__tests__/**/*.ts', '**/*.test.ts', '**/*.spec.ts'],
    rules: {
      // Allow `any` types in test files for mocking and test utilities
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
];
