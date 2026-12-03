import { defineConfig, configDefaults } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Git worktrees under .claude/worktrees carry their own copy of the suite.
    // Their `@` alias would resolve to this checkout's src, so collecting them
    // fails on modules that only exist on the other branch.
    exclude: [...configDefaults.exclude, '.claude/**', '**/*.db.test.ts'],
    // `*.db.test.ts` files need a real Postgres and run through
    // `npm run test:db` (see vitest.db.config.ts).
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
