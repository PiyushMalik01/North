import { defineConfig } from 'vitest/config';
import path from 'path';

/**
 * Tests that need a real Postgres: route handlers, guards and the XP writer.
 * Run with `npm run test:db`. They share one database and wipe it between
 * cases, so files run one at a time.
 */
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.db.test.ts'],
    globalSetup: ['src/test/db/global-setup.ts'],
    setupFiles: ['src/test/db/setup.ts'],
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
