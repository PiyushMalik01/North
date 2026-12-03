import { expect, test } from '@playwright/test';
import { Client } from 'pg';
import { STUDENT_EMAIL, answerCard, expectNoSidewaysScroll, signIn } from './helpers';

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

/** How many first-win rounds the server holds for the learner. */
const rounds = () =>
  withDb(async (db) =>
    Number(
      (await db.query(`SELECT count(*) FROM "PlayPrompt" WHERE "userId" = $1 AND kind = 'SWIPE_SORT'`, [USER_ID])).rows[0].count
    )
  );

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
    await page.getByRole('button', { name: /^Skip/ }).click();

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

  test('the first win is played before the form, and is not offered again after a reload', async ({ page }) => {
    await signIn(page, EMAIL);
    await page.goto('/onboarding');
    await expect(page.getByRole('heading', { name: 'Your first win' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Skip/ })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expect(page.getByRole('group', { name: 'Current card', exact: true })).toBeVisible();
    await answerCard(page);
    await expect(page.getByRole('status').filter({ hasText: /^(Right|Not quite)/ })).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.locator('input')).toHaveValue('Fresh');

    await page.reload();
    await expect(page.locator('input')).toHaveValue('Fresh');
    await expect(page.getByRole('heading', { name: 'Your first win' })).toHaveCount(0);
  });

  test('skipping the first win goes to the form, and a reload mid-round comes back to the same round', async ({ page }) => {
    await signIn(page, EMAIL);
    await page.goto('/onboarding');
    await expect(page.getByRole('group', { name: 'Current card', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('group', { name: 'Current card', exact: true })).toBeVisible();
    expect(await rounds()).toBe(1);
    await page.getByRole('button', { name: /^Skip/ }).click();
    await expect(page.locator('input')).toHaveValue('Fresh');
    await page.reload();
    await expect(page.locator('input')).toHaveValue('Fresh');
  });

  test('clicking a progress dot during the round does not leave it or make a second one', async ({ page }) => {
    await signIn(page, EMAIL);
    await page.goto('/onboarding');
    const card = page.getByRole('group', { name: 'Current card', exact: true });
    await expect(card).toBeVisible();
    await page.locator('[class~="gap-1.5"] > button').nth(3).click();
    await expect(card).toBeVisible();
    await expect(page.locator('input')).toHaveCount(0);
    expect(await rounds()).toBe(1);
  });

  test('a failed issue still reaches the form and is offered again next time, a 409 goes straight on', async ({ page }) => {
    await signIn(page, EMAIL);
    await page.route('**/api/play/prompts', (route) => route.fulfill({ status: 500, json: { error: 'boom' } }));
    await page.goto('/onboarding');
    await expect(page.getByRole('alert').filter({ hasText: /went wrong/ })).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.locator('input')).toHaveValue('Fresh');

    // A transient failure did not use the round up.
    await page.unroute('**/api/play/prompts');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Your first win' })).toBeVisible();

    await page.route('**/api/play/prompts', (route) => route.fulfill({ status: 409, json: { error: 'done' } }));
    await page.reload();
    await expect(page.locator('input')).toHaveValue('Fresh');
    await expect(page.getByRole('heading', { name: 'Your first win' })).toHaveCount(0);
  });
});
