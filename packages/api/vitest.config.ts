import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Suppress console output during tests for cleaner output
    silent: false,
    // Only show errors and warnings, suppress info/debug logs
    logHeapUsage: false,
    onConsoleLog: (log: string, type: 'stdout' | 'stderr'): boolean => {
      // Suppress DEBUG logs (too verbose for test output)
      if (log.includes('DEBUG')) {
        return false;
      }

      // Suppress INFO logs from cleanup operations
      if (
        log.includes('INFO') &&
        (log.includes('cleanup completed') ||
          log.includes('Starting webhook delivery cleanup') ||
          log.includes('Rolled up analytics day') ||
          log.includes('Analytics rollup finished') ||
          log.includes('Rolled up analytics month') ||
          log.includes('Removed old analytics'))
      ) {
        return false;
      }

      // Suppress expected errors/warnings from test cases
      if (type === 'stderr') {
        const expectedErrors = [
          'Turnstile verification failed',
          'Request failed',
          'Test error',
          // Webhook tests - expected errors/warnings
          'Webhook delivery failed',
          'Failed to trigger webhooks',
          'Webhook disabled after too many failures',
          'Webhook delivery cleanup failed',
          'Skipping delivery for disabled webhook',
          // Rate limit tests - expected errors
          'Rate limit check failed',
          'KV error',
          // Cache tests - expected warnings
          'Cache purge skipped',
          // Analytics rollup and auth tests - expected warnings
          'Analytics rollup is behind',
          'Analytics aggregation skipped',
          'Invalid Auth.js session token',
        ];

        if (expectedErrors.some((err) => log.includes(err))) {
          return false;
        }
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
