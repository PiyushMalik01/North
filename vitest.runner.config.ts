import { defineConfig } from 'vitest/config';
import path from 'path';

/**
 * Tests that need a real Piston runner (`npm run runner:up`, then PISTON_URL).
 * Run with `npm run test:runner`. They are skipped when PISTON_URL is not set.
 */
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.runner.test.ts'],
    testTimeout: 60_000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
