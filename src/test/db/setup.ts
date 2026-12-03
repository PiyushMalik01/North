import { afterAll, beforeEach, vi } from 'vitest';
import { testDatabaseUrl } from './url';

// Must be set before anything imports `@/lib/prisma`.
process.env.DATABASE_URL = testDatabaseUrl();
process.env.DIRECT_URL = testDatabaseUrl();
process.env.AUTH_SECRET ??= 'test-secret';

/**
 * Handlers find the caller through `auth()`. Loading the real Auth.js module
 * needs a Next.js request scope, so the tests replace it with a session the
 * test sets directly through `signInAs`. Everything after that (the guards,
 * the handler, Prisma, Postgres) is the real code.
 */
vi.mock('@/lib/auth', async () => {
  const { currentSession } = await import('./session');
  return { auth: async () => currentSession() };
});

beforeEach(async () => {
  const { resetDatabase } = await import('./helpers');
  const { signOut } = await import('./session');
  const { reset } = await import('@/lib/api/rate-limit');
  signOut();
  reset();
  await resetDatabase();
});

afterAll(async () => {
  const { prisma } = await import('@/lib/prisma');
  await prisma.$disconnect();
});
