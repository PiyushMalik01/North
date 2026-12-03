import { expect, test } from '@playwright/test';
import { Client } from 'pg';
import { STUDENT_EMAIL, signIn } from './helpers';

// Unique per run, so a crashed run or a parallel one never touches another's row.
const RUN = Date.now().toString(36);
const EMAIL = `e2e-onboarding-${RUN}@north.dev`;
const USER_ID = `e2e-onboarding-${RUN}`;

/** A learner with no profile row, using the seeded student's password. */
async function withDb<T>(run: (db: Client) => Promise<T>): Promise<T> {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    return await run(db);
  } finally {
    await db.end();
  }
}

const forgetLearner = () => withDb((db) => db.query('DELETE FROM "User" WHERE id = $1', [USER_ID]));

test.describe('onboarding is enforced', () => {
  test.beforeEach(async () => {
    await withDb((db) =>
      db.query(
        `INSERT INTO "User" (id, email, name, password, "updatedAt")
         SELECT $1, $2, 'Fresh', password, now() FROM "User" WHERE email = $3`,
        [USER_ID, EMAIL, STUDENT_EMAIL]
      )
    );
  });
  test.afterEach(forgetLearner);

  test('a new learner is sent to onboarding and reaches the dashboard with the personality steps skipped', async ({
    page,
  }) => {
    await signIn(page, EMAIL);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/onboarding/);

    // The name is already known, so it is prefilled rather than asked again.
    await expect(page.locator('input')).toHaveValue('Fresh');
    await page.locator('input').press('Enter');

    await expect(page.getByRole('heading', { name: /where are you studying/ })).toBeVisible();
    await page.getByPlaceholder('your college').fill('North College');
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByRole('heading', { name: /already know/i })).toBeVisible();
    await page.getByRole('button', { name: 'Nothing yet - skip' }).click();

    await expect(page.getByRole('heading', { name: /find your love/ })).toBeVisible();
    await page.getByRole('button', { name: 'Skip for now' }).click();

    await expect(page.getByText('left', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Skip for now' }).click();

    await expect(page.getByText('tap to continue')).toBeVisible();
    await page.getByRole('button', { name: 'Skip for now' }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    // Finished: onboarding is not a trap.
    await page.goto('/onboarding');
    await expect(page).toHaveURL(/\/onboarding/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
