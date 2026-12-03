import { expect, test, type Page } from '@playwright/test';
import {
  answerCard,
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
  await forgetPractice(learners);
  learners = [];
});

async function learnerWithPractice(page: Page, count = 3): Promise<Learner> {
  const [l] = (learners = await createLearners(tag(), ['Plucky']));
  await seedPractice(l, count);
  await signIn(page, l.email);
  return l;
}

const card = (page: Page) => page.getByRole('group', { name: 'Current card', exact: true });
const sureGroup = (page: Page) => card(page).getByRole('group', { name: 'How sure are you?' });
const verdict = (page: Page) => page.getByRole('status').filter({ hasText: /^(Right|Not quite)/ });

/** Answer the card on screen by keyboard alone, then move on with Enter. */
async function playCard(page: Page): Promise<void> {
  await expect(card(page)).toBeVisible();
  await answerCard(page);
  // An echo asks for a confidence first; a quiz goes straight to the verdict.
  await sureGroup(page).or(verdict(page)).first().waitFor();
  if ((await verdict(page).count()) === 0) await page.keyboard.press('s');
  await expect(verdict(page)).toBeVisible();
  await page.keyboard.press('Enter');
}

test('a learner plays a short Stack to the recap by keyboard', async ({ page }) => {
  await learnerWithPractice(page);
  await page.goto('/spark/stack');
  await expect(page.getByTestId('clock')).toBeVisible();
  await expectNoSidewaysScroll(page);

  const recap = page.getByText('aaj ka ho gaya');
  // One turn per card of the Stack, and one more to see the recap: never an endless loop.
  const total = Number(/of (\d+)/.exec(await page.getByText(/Card \d+ of \d+/).first().innerText())?.[1]);
  for (let turn = 0; turn <= total; turn++) {
    await card(page).or(recap).first().waitFor();
    if ((await recap.count()) > 0) break;
    await playCard(page);
  }
  await expect(page.getByText('aaj ka ho gaya')).toBeVisible();
  await expect(page.getByText(/\d+ of \d+ right\. Best combo/)).toBeVisible();
  await expectNoSidewaysScroll(page);

  // A finished Stack shows its recap again, and no card.
  await page.reload();
  await expect(page.getByText('aaj ka ho gaya')).toBeVisible();
  await expect(card(page)).toHaveCount(0);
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
  await expect(card(page)).toBeVisible();

  await page.goto('/dashboard');
  await expect(page.getByText(/^1 of \d+$/)).toBeVisible();
  await expect(page.getByText(/\d+ of 150/)).toBeVisible();
  // At 400 px the three figures must fit inside the panel.
  const panel = page.getByRole('heading', { name: "Today's practice" }).locator('..');
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expectNoSidewaysScroll(page);
});

test('calm mode hides the clock', async ({ page }) => {
  await learnerWithPractice(page);
  await page.goto('/settings');
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/profile') && r.request().method() === 'PATCH');
  await page.getByRole('switch', { name: 'Calm mode' }).click();
  expect((await saved).ok()).toBe(true);
  await expect(page.getByRole('switch', { name: 'Calm mode' })).toBeChecked();

  await page.goto('/spark/stack');
  await expect(card(page)).toBeVisible();
  await expect(page.getByTestId('clock')).toHaveCount(0);
});

test('a failed answer keeps the choice and offers a retry', async ({ page }) => {
  await learnerWithPractice(page);
  await page.goto('/spark/stack');
  await expect(card(page)).toBeVisible();
  let fail = true;
  await page.route('**/api/play/prompts/*', (route) =>
    fail && route.request().postData()?.includes('answer') ? route.abort() : route.continue()
  );
  await answerCard(page);
  await sureGroup(page).or(page.getByRole('alert').filter({ hasText: 'Could not' })).first().waitFor();
  if (await sureGroup(page).count()) await page.keyboard.press('s');
  await expect(page.getByRole('alert').filter({ hasText: 'no answer from the server' })).toBeVisible();
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(verdict(page)).toBeVisible();
});

test('a learner with nothing to practise gets an empty state, not a spinner', async ({ page }) => {
  learners = await createLearners(tag(), ['Idle']);
  await signIn(page, learners[0].email);
  // Whatever the practice pool holds, an empty deal is what this test is about.
  await page.route('**/api/play/stack', (route) =>
    route.fulfill({ json: { id: null, day: '2026-01-01', cards: [] } })
  );
  await page.goto('/spark/stack');
  await expect(page.getByText('Nothing to practise yet')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the skill map' })).toBeVisible();
});
