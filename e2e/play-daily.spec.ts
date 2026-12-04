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
  // The share text is the header line and the squares line, and nothing else: no code, no answer.
  const share = (await page.getByRole('img', { name: /guess 1 wrong/ }).locator('xpath=..').textContent()) ?? '';
  expect(share).toMatch(/^North #\d+ 2\/4\u{1F7E5}\u{1F7E9}$/u);
  expect(share).not.toContain(code);
});

/** A learner who solved first time, on a finished page. */
async function solved(page: Page) {
  await learner(page);
  await page.goto('/spark/daily');
  await guess(page, await answerOf(page));
  await expect(page.getByText('Solved in 1 of 4.').first()).toBeVisible();
}

test('Copy puts the share text on the clipboard', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are a Chromium feature');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await solved(page);
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByText('Copied to the clipboard.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^North #\d+ 1\/4\r?\n\u{1F7E9}$/u);
});

test('without a clipboard the share text is shown to copy by hand', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await solved(page);
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByText('Copying is not available here.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Text to share' })).toHaveValue(/^North #\d+ 1\/4\n\u{1F7E9}$/u);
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

/** The dashboard words for the One-Shot state the server reports now, so the test never depends on the clock. */
async function lineNow(page: Page): Promise<RegExp> {
  const { oneShot } = (await (await page.request.get('/api/play/today')).json()) as {
    oneShot: { state: string; tries: number };
  };
  const text =
    oneShot.state === 'new'
      ? 'not played'
      : oneShot.state === 'solved'
        ? `solved in ${oneShot.tries}`
        : oneShot.state === 'failed'
          ? 'missed'
          : `${oneShot.tries} ${oneShot.tries === 1 ? 'guess' : 'guesses'} used`;
  return new RegExp(`Puzzle of the day: ${text} One puzzle`);
}

test('a long guess does not widen the page, and the dashboard line follows the state', async ({ page }) => {
  await learner(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: await lineNow(page) })).toBeVisible();
  await page.getByRole('link', { name: /Puzzle of the day/ }).click();
  await expect(page).toHaveURL(/\/spark\/daily/);
  const answer = await answerOf(page);

  await guess(page, 'a'.repeat(80));
  await expect(page.getByText('Hint 1:')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: await lineNow(page) })).toBeVisible();

  await page.goto('/spark/daily');
  await guess(page, answer);
  await expect(page.getByText('Solved in 2 of 4.').first()).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: await lineNow(page) })).toBeVisible();
});

test('too many guesses keeps what was typed', async ({ page }) => {
  await learner(page);
  await page.goto('/spark/daily');
  await page.route('**/api/play/oneshot', (route) =>
    route.request().method() === 'POST' ? route.fulfill({ status: 429, json: { error: 'slow' } }) : route.continue()
  );
  await guess(page, 'typed and kept');
  await expect(page.getByRole('alert').filter({ hasText: 'Too many guesses' })).toBeVisible();
  await expect(field(page)).toHaveValue('typed and kept');
  await expect(page.getByRole('list', { name: 'Your guesses' })).toHaveCount(0);
});
