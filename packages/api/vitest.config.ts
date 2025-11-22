import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Suppress console output during tests for cleaner output
    silent: false,
    // Only show errors and warnings, suppress info/debug logs
    logHeapUsage: false,
    onConsoleLog: (log: string, type: 'stdout' | 'stderr'): boolean => {
      // Suppress intentional error logs from test cases
      if (
        type === 'stderr' &&
        (log.includes('Turnstile verification failed') ||
          (log.includes('Request failed') && log.includes('Test error')))
      ) {
        return false;
      }
      return true;
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'dist/', '**/*.test.ts', '**/*.spec.ts'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@database': path.resolve(__dirname, '..', 'database'),
    },
  },
});
