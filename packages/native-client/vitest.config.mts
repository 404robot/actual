import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^#/,
        replacement: fileURLToPath(new URL('./src/', import.meta.url)),
      },
    ],
  },
  test: {
    globals: true,
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    // Budgets are created, migrated and uploaded for real
    testTimeout: 30_000,
    hookTimeout: 40_000,
    onConsoleLog(_log, type) {
      return type === 'stderr';
    },
  },
});
