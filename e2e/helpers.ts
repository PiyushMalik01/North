import { expect, type Page } from '@playwright/test';

/** Seeded accounts. See `prisma/seeds/users.ts` and the SEED_ variables. */
export const STUDENT_EMAIL = 'rohan@north.dev';
export const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@north.dev';

/** Saved sessions, written by `auth.setup.ts` and never committed. */
export const STUDENT_SESSION = 'e2e/.auth/student.json';
export const ADMIN_SESSION = 'e2e/.auth/admin.json';

function password(): string {
  const value = process.env.SEED_PASSWORD;
  if (!value)
    throw new Error(
      'SEED_PASSWORD is not set. It is the password the seed gave the demo accounts.'
    );
  return value;
}

export async function signIn(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password());
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

/** Fails the test if the page is wider than the screen. */
export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  );
  expect(overflows, 'the page scrolls sideways').toBe(false);
}

/** Collects browser errors so a test can assert there were none. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/**
 * Forget the student's skill test attempts, so a test can start one from
 * nothing. Safe to call before and after: the suite only ever runs against a
 * local database (see playwright.config.ts).
 */
export async function forgetStudentAttempts(): Promise<void> {
  const { prisma } = await import('@/lib/prisma');
  const user = await prisma.user.findUniqueOrThrow({
    where: { email: STUDENT_EMAIL },
    select: { id: true },
  });
  await prisma.assessmentAttempt.deleteMany({ where: { userId: user.id } });
  // Starting a test is rate limited per learner; a re-run must not spend that budget.
  await prisma.rateLimitWindow.deleteMany({ where: { key: { startsWith: `assessments:start:${user.id}` } } });
}
