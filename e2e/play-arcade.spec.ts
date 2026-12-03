import { expect, test, type Page } from '@playwright/test';
import {
  createLearners,
  expectNoSidewaysScroll,
  forgetLearners,
  forgetPractice,
  newestPrompt,
  openJavaScript,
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

async function learner(page: Page, open = true): Promise<Learner> {
  const [l] = (learners = await createLearners(tag(), ['Arcade']));
  if (open) await openJavaScript(l);
  await signIn(page, l.email);
  return l;
}

const card = (page: Page) => page.getByRole('group', { name: 'Current card', exact: true });
const verdict = (page: Page) => page.getByRole('status').filter({ hasText: /^(Right|Not quite)/ });
const press = async (page: Page, key: string, times = 1) => {
  for (let i = 0; i < times; i++) await page.keyboard.press(key);
};

/** Play the card on screen by keyboard alone, to its verdict. Any answer will do. */
const PLAY: Record<string, (page: Page) => Promise<void>> = {
  Predict: (p) => press(p, '1'),
  'Big O': (p) => press(p, '1'),
  'Bug hunt': async (p) => {
    await press(p, 'ArrowDown');
    await press(p, 'Enter');
  },
  'Put in order': async (p) => {
    const use = Number(/Use (\d+) of these/.exec((await card(p).innerText()) ?? '')?.[1]);
    const pool = card(p).getByRole('list', { name: 'Lines to place' }).getByRole('button');
    await pool.first().focus();
    // Focus follows the line that was placed, so Enter alone fills the answer.
    await press(p, 'Enter', use);
    await expect(card(p).getByText(`Your answer (${use} of ${use})`)).toBeVisible();
    await expect(card(p).getByRole('button', { name: 'Check my order' })).toBeFocused();
    await press(p, 'Enter');
  },
  'Wait for it': async (p) => {
    await expect(card(p).getByRole('button', { name: /^Fine/ })).toBeVisible();
    await press(p, 'f');
  },
  'Swipe sort': (p) => press(p, 'ArrowRight', 8),
  'Event loop': async (p) => {
    await expect(card(p).getByText(/Call 1 of/)).toBeVisible();
    await press(p, '1', 5);
  },
  Regex: (p) => press(p, 'm', 16),
};

test('every kind plays by keyboard to its verdict, without sideways page scroll', async ({ page }) => {
  test.slow();
  await learner(page);
  for (const [name, play] of Object.entries(PLAY)) {
    await page.goto('/spark/arcade');
    await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await expect(card(page)).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Opening' })).toHaveCount(0);
    await expectNoSidewaysScroll(page);
    await play(page);
    await expect(verdict(page)).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expect(page.getByRole('button', { name: 'Another one' })).toBeVisible();
  }
});

test('a missed Parsons card can be retried once, with the solution shown after', async ({ page }) => {
  const l = await learner(page);
  await page.goto('/spark/arcade');
  await page.getByRole('button', { name: /^Put in order/ }).click();
  await expect(card(page)).toBeVisible();

  // The line that belongs to no working order goes first, so this is a sure miss.
  const { payload, answer } = await newestPrompt(l, 'PARSONS');
  const lines = (payload as { lines: { id: string; text: string }[]; use: number }).lines;
  const use = (payload as { use: number }).use;
  const used = new Set((answer as { accepted: string[][] }).accepted[0]);
  const odd = lines.find((x) => !used.has(x.id))!;
  const pool = card(page).getByRole('list', { name: 'Lines to place' });
  await pool.getByRole('button', { name: odd.text, exact: true }).first().click();
  for (let i = 1; i < use; i++) await pool.getByRole('button').first().click();
  await card(page).getByRole('button', { name: 'Check my order' }).click();

  await expect(verdict(page)).toHaveText(/Not quite/);
  await expect(card(page).getByText('Not here')).toBeVisible();
  await page.getByRole('button', { name: /Try once more/ }).click();

  // The retry is a new, untimed card; it shows the solution whatever the result.
  await expect(card(page).getByText('Your answer (0 of')).toBeVisible();
  await expect(page.getByTestId('clock')).toHaveCount(0);
  const retryPool = card(page).getByRole('list', { name: 'Lines to place' });
  for (let i = 0; i < use; i++) await retryPool.getByRole('button').first().click();
  await card(page).getByRole('button', { name: 'Check my order' }).click();
  await expect(verdict(page)).toBeVisible();
  await expect(card(page).getByText('The solution:')).toBeVisible();
  await expect(page.getByRole('button', { name: /Try once more/ })).toHaveCount(0);
});

test('a card survives a reload in the middle, and Back returns to the list', async ({ page }) => {
  await learner(page);
  await page.goto('/spark/arcade');
  await page.getByRole('button', { name: /^Predict/ }).click();
  await expect(card(page)).toBeVisible();
  await page.reload();
  await expect(card(page)).toBeVisible();
  await page.getByRole('button', { name: 'Back to the list' }).click();
  await expect(page.getByRole('button', { name: /^Predict/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Predict/ })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});

test('a learner with JavaScript locked is told there is nothing to practise yet', async ({ page }) => {
  await learner(page, false);
  await page.goto('/spark/arcade');
  await expect(page.getByRole('button', { name: /^Echoes/ })).toHaveCount(0);
  await page.getByRole('button', { name: /^Predict/ }).click();
  await expect(page.getByText('Nothing to practise here yet.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the skill map' })).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test('echoes are offered only when some are due', async ({ page }) => {
  const [l] = (learners = await createLearners(tag(), ['Echo']));
  await seedPractice(l, 1);
  await signIn(page, l.email);
  await page.goto('/spark/arcade');
  await expect(page.getByRole('button', { name: /^Echoes/ })).toBeVisible();
});

test('reduced motion gives the calm layouts, which play to a verdict', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await learner(page);
  const start = async (name: RegExp) => {
    await page.goto('/spark/arcade');
    await page.getByRole('button', { name }).click();
    await expect(card(page)).toBeVisible();
  };
  const check = card(page).getByRole('button', { name: 'Check my answers' });

  await start(/^Event loop/);
  await expect(card(page).getByText(/Choose a lane for each call/)).toBeVisible();
  await press(page, '1', 5);
  await expectNoSidewaysScroll(page);
  await check.click();
  await expect(verdict(page)).toBeVisible();

  await start(/^Regex/);
  await card(page).getByRole('checkbox').first().check();
  await expectNoSidewaysScroll(page);
  await check.click();
  await expect(verdict(page)).toBeVisible();

  await start(/^Big O/);
  await expect(card(page).getByRole('img', { name: /array of 8 cells/ })).toBeVisible();
  await expect(card(page).getByRole('button', { name: 'Replay' })).toBeVisible({ timeout: 20_000 });
  await press(page, '1');
  await expect(verdict(page)).toBeVisible();
});

test('inside a Stack the retry is played, then the Stack carries on', async ({ page }) => {
  const l = await learner(page);
  const issue = async (kind: string) =>
    ((await (await page.request.post('/api/play/prompts', { data: { kind } })).json()) as { promptId: string }).promptId;
  const parsons = await issue('PARSONS');
  const predict = await issue('PREDICT');
  await page.route('**/api/play/stack', (route) =>
    route.fulfill({
      json: {
        id: null,
        day: '2026-01-01',
        cards: [
          { promptId: parsons, kind: 'PARSONS', position: 0, state: 'new' },
          { promptId: predict, kind: 'PREDICT', position: 1, state: 'new' },
        ],
      },
    })
  );
  await page.goto('/spark/stack');
  await expect(card(page)).toBeVisible();

  const { payload, answer } = await newestPrompt(l, 'PARSONS');
  const lines = (payload as { lines: { id: string; text: string }[] }).lines;
  const use = (payload as { use: number }).use;
  const used = new Set((answer as { accepted: string[][] }).accepted[0]);
  const pool = card(page).getByRole('list', { name: 'Lines to place' });
  await pool.getByRole('button', { name: lines.find((x) => !used.has(x.id))!.text, exact: true }).first().click();
  for (let i = 1; i < use; i++) await pool.getByRole('button').first().click();
  await card(page).getByRole('button', { name: 'Check my order' }).click();
  await expect(verdict(page)).toHaveText(/Not quite/);
  await page.getByRole('button', { name: /Try once more/ }).click();

  await expect(page.getByText('Card 1 of 2')).toBeVisible();
  await expect(card(page).getByText('Your answer (0 of')).toBeVisible();
  for (let i = 0; i < use; i++) await card(page).getByRole('list', { name: 'Lines to place' }).getByRole('button').first().click();
  await card(page).getByRole('button', { name: 'Check my order' }).click();
  await expect(card(page).getByText('The solution:')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page.getByText('Card 2 of 2')).toBeVisible();
  await expect(card(page).getByRole('list').getByRole('button').first()).toBeVisible();
});

test('asking for a card says what went wrong and can be tried again', async ({ page }) => {
  await learner(page);
  await page.goto('/spark/arcade');
  let fail: 'abort' | 429 | null = 429;
  await page.route('**/api/play/prompts', (route) =>
    fail === 429 ? route.fulfill({ status: 429, json: { ok: false, error: 'slow' } }) : fail ? route.abort() : route.continue()
  );
  await page.getByRole('button', { name: /^Predict/ }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Too many tries' })).toBeVisible();
  fail = 'abort';
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'no answer from the server' })).toBeVisible();
  fail = null;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(card(page)).toBeVisible();
});

test('a retry the server refuses is hidden with a plain line', async ({ page }) => {
  const l = await learner(page);
  await page.goto('/spark/arcade');
  await page.getByRole('button', { name: /^Put in order/ }).click();
  await expect(card(page)).toBeVisible();
  const { payload, answer } = await newestPrompt(l, 'PARSONS');
  const lines = (payload as { lines: { id: string; text: string }[] }).lines;
  const use = (payload as { use: number }).use;
  const used = new Set((answer as { accepted: string[][] }).accepted[0]);
  const pool = card(page).getByRole('list', { name: 'Lines to place' });
  await pool.getByRole('button', { name: lines.find((x) => !used.has(x.id))!.text, exact: true }).first().click();
  for (let i = 1; i < use; i++) await pool.getByRole('button').first().click();
  await card(page).getByRole('button', { name: 'Check my order' }).click();
  await expect(verdict(page)).toHaveText(/Not quite/);
  await page.route('**/api/play/prompts', (route) =>
    route.fulfill({ status: 409, json: { ok: false, error: 'There is no retry for this card.' } })
  );
  await page.getByRole('button', { name: /Try once more/ }).click();
  await expect(page.getByText('There is no retry for this card.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Try once more/ })).toHaveCount(0);
});
