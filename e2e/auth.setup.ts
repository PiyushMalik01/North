import { test as setup } from '@playwright/test';
import { ADMIN_EMAIL, ADMIN_SESSION, STUDENT_EMAIL, STUDENT_SESSION, signIn } from './helpers';

/**
 * Sign in once per account and keep the session for every test.
 *
 * The app limits sign-in attempts per account, as it should. Signing in at the
 * top of each test would spend that budget and lock the account out part way
 * through a second run.
 */
setup('sign in as the seeded student', async ({ page }) => {
  await signIn(page, STUDENT_EMAIL);
  await page.context().storageState({ path: STUDENT_SESSION });
});

setup('sign in as the seeded admin', async ({ page }) => {
  await signIn(page, ADMIN_EMAIL);
  await page.context().storageState({ path: ADMIN_SESSION });
});
