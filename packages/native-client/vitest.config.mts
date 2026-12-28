import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    setupFiles: ['test/setup.ts'],
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    // Budgets are created, migrated and uploaded for real
    testTimeout: 30_000,
    hookTimeout: 40_000,
    onConsoleLog(_log, type) {
      return type === 'stderr';
    },
  },
});
