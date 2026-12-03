import { expect, test, type Page } from '@playwright/test';
import {
  createLearners,
  expectNoSidewaysScroll,
  forgetLearners,
  forgetPractice,
  seedPractice,
  signIn,
  type Learner,
} from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  await forgetPractice();
  learners = [];
});

async function learnerWithPractice(page: Page, count = 3): Promise<Learner> {
  const [l] = (learners = await createLearners(tag(), ['Plucky']));
  await seedPractice(l, count);
  await signIn(page, l.email);
  return l;
}

const options = (page: Page) => page.getByRole('list').getByRole('button');
const verdict = (page: Page) => page.getByRole('status').filter({ hasText: /^(Right|Not quite)/ });

/** Answer the card on screen by keyboard alone, then move on with Enter. */
async function playCard(page: Page): Promise<void> {
  await expect(options(page).first()).toBeVisible();
  await page.keyboard.press('1');
  const sure = page.getByRole('group', { name: 'How sure are you?' });
  if (await sure.isVisible()) await page.keyboard.press('s');
  await expect(verdict(page)).toBeVisible();
  await page.keyboard.press('Enter');
}

test('a learner plays a short Stack to the recap by keyboard', async ({ page }) => {
  await learnerWithPractice(page);
  await page.goto('/spark/stack');
  await expect(page.getByTestId('clock')).toBeVisible();
  await expectNoSidewaysScroll(page);

  for (let i = 0; i < 12 && !(await page.getByText('aaj ka ho gaya').isVisible()); i++) {
    await playCard(page);
    await expect(options(page).first().or(page.getByText('aaj ka ho gaya'))).toBeVisible();
  }
  await expect(page.getByText('aaj ka ho gaya')).toBeVisible();
  await expect(page.getByText(/\d+ of \d+ right\. Best combo/)).toBeVisible();
  await expectNoSidewaysScroll(page);

  // A finished Stack shows its recap again, and no card.
  await page.reload();
  await expect(page.getByText('aaj ka ho gaya')).toBeVisible();
  await expect(options(page)).toHaveCount(0);
});

test('a reload in the middle resumes at the same card and the dashboard shows the progress', async ({ page }) => {
  await learnerWithPractice(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: "Today's practice" })).toBeVisible();
  await expect(page.getByText('Start', { exact: true })).toBeVisible();

  await page.goto('/spark/stack');
  await playCard(page);
  await expect(page.getByText(/Card 2 of \d+/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Card 2 of \d+/)).toBeVisible();
  await expect(options(page).first()).toBeVisible();

  await page.goto('/dashboard');
  await expect(page.getByText(/^1 of \d+$/)).toBeVisible();
  await expect(page.getByText(/\d+ of 150/)).toBeVisible();
});

test('calm mode hides the clock', async ({ page }) => {
  await learnerWithPractice(page);
  await page.goto('/settings');
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/profile') && r.request().method() === 'PATCH');
  await page.getByRole('switch', { name: 'Calm mode' }).click();
  expect((await saved).ok()).toBe(true);
  await expect(page.getByRole('switch', { name: 'Calm mode' })).toBeChecked();

  await page.goto('/spark/stack');
  await expect(options(page).first()).toBeVisible();
  await expect(page.getByTestId('clock')).toHaveCount(0);
});

test('a failed answer keeps the choice and offers a retry', async ({ page }) => {
  await learnerWithPractice(page);
  await page.goto('/spark/stack');
  await expect(options(page).first()).toBeVisible();
  let fail = true;
  await page.route('**/api/play/prompts/*', (route) =>
    fail && route.request().postData()?.includes('answer') ? route.abort() : route.continue()
  );
  await page.keyboard.press('1');
  if (await page.getByRole('group', { name: 'How sure are you?' }).isVisible()) await page.keyboard.press('s');
  await expect(page.getByRole('alert').filter({ hasText: 'Could not reach' })).toBeVisible();
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(verdict(page)).toBeVisible();
});

test('a learner with nothing to practise gets an empty state, not a spinner', async ({ page }) => {
  learners = await createLearners(tag(), ['Idle']);
  await signIn(page, learners[0].email);
  await page.goto('/spark/stack');
  await expect(page.getByText('Nothing to practise yet')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the skill map' })).toBeVisible();
});
