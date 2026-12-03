import { expect, test, type Page } from '@playwright/test';
import { PREDICT_ITEMS } from '../src/lib/play/items/predict';
import { createLearners, expectNoSidewaysScroll, forgetLearners, signIn, type Learner } from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  learners = [];
});

async function learner(page: Page): Promise<Learner> {
  const [l] = (learners = await createLearners(tag(), ['Daily']));
  await signIn(page, l.email);
  return l;
}

const field = (page: Page) => page.getByLabel('What does it print?');
const guess = async (page: Page, text: string) => {
  await field(page).fill(text);
  await field(page).press('Enter');
};
const codeOf = async (page: Page) => (await page.getByRole('region', { name: 'Puzzle code' }).textContent()) ?? '';

/** The real answer for this learner's variant, found by the code the page shows. */
async function answerOf(page: Page): Promise<string> {
  const code = await codeOf(page);
  for (const item of PREDICT_ITEMS) {
    const v = item.variants.find((x) => x.code === code);
    if (v) return v.output;
  }
  throw new Error('The puzzle on screen is not a known item');
}

test('solving on a later guess pays, and a reload shows the finished state with a safe share text', async ({ page }) => {
  await learner(page);
  await page.goto('/spark/daily');
  await expect(page.getByRole('heading', { name: /^Puzzle #\d+/ })).toBeVisible();
  // Nothing is revealed before the first guess.
  await expect(page.getByRole('list', { name: 'Hints' })).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Your guesses' })).toHaveCount(0);
  await expect(page.getByText('4 guesses left of 4.')).toBeVisible();
  const answer = await answerOf(page);
  const code = await codeOf(page);

  await guess(page, 'definitely not');
  await expect(page.getByText('✗ Wrong')).toBeVisible();
  await expect(page.getByText('Hint 1:')).toBeVisible();
  await expect(page.getByText('3 guesses left of 4.')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Hint 1 is shown' })).toHaveCount(1);
  await expect(field(page)).toBeFocused();

  await guess(page, answer);
  await expect(page.getByText('Solved in 2 of 4.')).toBeVisible();
  await expect(page.getByText('+5 XP.')).toBeVisible();
  await expect(field(page)).toHaveCount(0);

  await page.reload();
  await expect(page.getByText('Finished for today.')).toBeVisible();
  await expect(page.getByText('Solved in 2 of 4.')).toBeVisible();
  await expect(field(page)).toHaveCount(0);
  const result = (await page.getByRole('region', { name: 'Result' }).textContent()) ?? '';
  expect(result).toContain('North #');
  expect(result).toContain('2/4');
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByRole('status').filter({ hasText: /Copied|Copying is not available/ })).toBeVisible();
  // The share block is the part of the result below the explanation: it has no code and no answer.
  const share = (await page.getByRole('img', { name: /guess 1 wrong/ }).locator('xpath=..').textContent()) ?? '';
  expect(share).toContain('North #');
  expect(share).not.toContain(answer);
  expect(share).not.toContain(code);
});

test('four misses lose the puzzle', async ({ page }) => {
  await learner(page);
  await page.goto('/spark/daily');
  for (let i = 1; i <= 4; i++) {
    await expect(field(page)).toBeVisible();
    await guess(page, `miss ${i}`);
    await expect(page.getByText(`Guess ${i}`, { exact: true })).toBeVisible();
  }
  await expect(page.getByText('Out of guesses.')).toBeVisible();
  await expect(page.getByText('No XP for a miss.')).toBeVisible();
  await expect(page.getByText(/X\/4/)).toBeVisible();
  await expect(page.getByText('Hint 3:')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Out of guesses.')).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test('a bad guess is stopped before the request, and a server failure keeps what was typed', async ({ page }) => {
  await learner(page);
  await page.goto('/spark/daily');
  let posts = 0;
  await page.route('**/api/play/oneshot', (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    posts++;
    return posts === 1 ? route.fulfill({ status: 500, json: { error: 'boom' } }) : route.continue();
  });
  await field(page).press('Enter');
  await expect(page.getByText('Type a guess first.')).toBeVisible();
  await guess(page, 'x'.repeat(81));
  await expect(page.getByText('A guess is at most 80 characters.')).toBeVisible();
  expect(posts).toBe(0);

  await guess(page, 'kept guess');
  await expect(page.getByRole('alert').filter({ hasText: 'Something went wrong' })).toBeVisible();
  await expect(field(page)).toHaveValue('kept guess');
  await field(page).press('Enter');
  await expect(page.getByText('Guess 1', { exact: true })).toBeVisible();
  await expect(field(page)).toHaveValue('');
});

test('a long guess does not widen the page, and the dashboard line follows the state', async ({ page }) => {
  await learner(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: /Today's One-Shot: not played/ })).toBeVisible();
  await page.getByRole('link', { name: /Today's One-Shot/ }).click();
  await expect(page).toHaveURL(/\/spark\/daily/);
  const answer = await answerOf(page);

  await guess(page, 'a'.repeat(80));
  await expect(page.getByText('Hint 1:')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: /Today's One-Shot: 1 guess used/ })).toBeVisible();

  await page.goto('/spark/daily');
  await guess(page, answer);
  await expect(page.getByText('Solved in 2 of 4.')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: /Today's One-Shot: solved in 2/ })).toBeVisible();
});
