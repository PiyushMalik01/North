import { expect, test, type Page } from '@playwright/test';
import { Client } from 'pg';
import { createLearners, expectNoSidewaysScroll, forgetLearners, newestPrompt, signIn, watchErrors, type Learner } from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);
const SHOTS = 'test-results/dailybug';

async function db<T>(run: (c: Client) => Promise<T>): Promise<T> {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    return await run(c);
  } finally {
    await c.end();
  }
}

let learners: Learner[] = [];
let postsBefore: string[] = [];
test.beforeEach(async () => {
  postsBefore = await db(async (c) => (await c.query(`SELECT id FROM "Post" WHERE id LIKE 'daily-bug-%'`)).rows.map((r) => r.id));
});
let undo: (() => Promise<void>)[] = [];
let extra: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  learners = [];
  // The day's thread is made by the first answer; take away only the one this run made.
  await db((c) => c.query(`DELETE FROM "Post" WHERE id LIKE 'daily-bug-%' AND id <> ALL($1)`, [postsBefore]));
  for (const f of undo.reverse()) await f();
  undo = [];
  await forgetLearners(extra);
  extra = [];
});

/** Makes the `daily-bug` community (and an active admin to write its post) exist or not, and puts everything back after. */
async function thread(present: boolean): Promise<void> {
  const t = tag();
  await db(async (c) => {
    const had = (await c.query(`SELECT 1 FROM "Community" WHERE slug = 'daily-bug'`)).rowCount;
    if (present && !had) {
      await c.query(`INSERT INTO "Community" (id, slug, name, description) VALUES ($1, 'daily-bug', 'Daily Bug', 'Made by a browser test.')`, [`e2e-dailybug-${t}`]);
      undo.push(() => db((d) => d.query(`DELETE FROM "Community" WHERE id = $1`, [`e2e-dailybug-${t}`])).then(() => undefined));
    }
    if (!present && had) {
      await c.query(`UPDATE "Community" SET slug = $1 WHERE slug = 'daily-bug'`, [`daily-bug-held-${t}`]);
      undo.push(() => db((d) => d.query(`UPDATE "Community" SET slug = 'daily-bug' WHERE slug = $1`, [`daily-bug-held-${t}`])).then(() => undefined));
    }
    const admin = (await c.query(`SELECT 1 FROM "User" WHERE role = 'ADMIN' AND status = 'ACTIVE'`)).rowCount;
    if (present && !admin) {
      extra = await createLearners(t, ['Admin']);
      await c.query(`UPDATE "User" SET role = 'ADMIN', status = 'ACTIVE' WHERE id = $1`, [extra[0].id]);
    }
  });
}

async function learner(page: Page, words = ['Bug'], calm = false): Promise<Learner[]> {
  learners = await createLearners(tag(), words);
  if (calm) await db((c) => c.query(`UPDATE "UserProfile" SET "calmMode" = true WHERE "userId" = $1`, [learners[0].id]));
  await signIn(page, learners[0].email);
  return learners;
}

const card = (page: Page) => page.getByRole('group', { name: "Today's bug" });
const lines = (page: Page) => card(page).getByRole('button');
const shot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize()?.width}.png`, fullPage: true });

/** The stored card's key, read from the database: the bug line and why. */
async function key(l: Learner): Promise<{ bugLine: number; explanation: string }> {
  return (await newestPrompt(l, 'BUG_HUNT')).answer as { bugLine: number; explanation: string };
}

test('the open bug shows one card with a clock, and a right pick pays and survives a reload', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are a Chromium feature');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = watchErrors(page);
  await thread(true);
  const [me] = await learner(page);
  await page.goto('/spark/bug');
  await expect(page.getByRole('heading', { name: /^Daily bug #\d+$/ })).toBeVisible();
  await expect(page.getByText('One try: your first pick is your answer.')).toBeVisible();
  await expect(lines(page).first()).toBeVisible();
  await expect(page.getByTestId('clock')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Result' })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shot(page, 'open');

  const { bugLine } = await key(me);
  await lines(page).nth(bugLine).click();
  await expect(page.getByText('You found the bug.')).toBeVisible();
  await expect(page.getByText('+5 XP.')).toBeVisible();
  await expect(card(page).getByText('Bug', { exact: true })).toBeVisible();
  const share = page.getByRole('region', { name: 'Result' }).locator('p', { hasText: /^North bug #/ });
  await expect(share).toHaveText(/^North bug #\d+: found it\s/);
  await expect(share).not.toContainText('function');
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByText('Copied to the clipboard.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^North bug #\d+: found it\r?\n/);
  const link = page.getByRole('link', { name: 'Talk about this bug' });
  await expect(link).toHaveAttribute('href', /^\/huddle\/post\/daily-bug-/);
  await expectNoSidewaysScroll(page);
  await shot(page, 'solved');

  await page.reload();
  await expect(page.getByText('Finished for today.')).toBeVisible();
  await expect(page.getByText('You found the bug.')).toBeVisible();
  await expect(page.getByText('+5 XP.')).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Result' }).locator('p', { hasText: /^North bug #/ })).toHaveText(/found it/);
  await expect(link).toBeVisible();
  await shot(page, 'solved-reload');
  expect(errors).toEqual([]);
});

test('with no discussion thread the result has no link and no broken text', async ({ page }) => {
  await thread(false);
  const [me] = await learner(page);
  await page.goto('/spark/bug');
  await expect(lines(page).first()).toBeVisible();
  await lines(page).nth((await key(me)).bugLine).click();
  await expect(page.getByText('You found the bug.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Talk about this bug' })).toHaveCount(0);
  // Only a leaked value on its own: the day's bug is code and prose that may say "null" itself.
  await expect(page.getByText(/^(undefined|null)$|\[object /)).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('You found the bug.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Talk about this bug' })).toHaveCount(0);
});

test('a wrong pick shows the explanation, no XP, and stays missed after a reload', async ({ page }) => {
  const [me] = await learner(page);
  await page.goto('/spark/bug');
  await expect(lines(page).first()).toBeVisible();
  const { bugLine, explanation } = await key(me);
  await lines(page).nth(bugLine === 0 ? 1 : 0).click();
  await expect(page.getByText('You missed this one.')).toBeVisible();
  await expect(page.getByText(explanation)).toBeVisible();
  await expect(page.getByText(/\+\d+ XP/)).toHaveCount(0);
  await expect(page.getByText(/lost|failed|streak/i)).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shot(page, 'missed');
  await page.reload();
  await expect(page.getByText('You missed this one.')).toBeVisible();
  await expect(page.getByText(/found it|missed it/).first()).toContainText('missed it');
  await expect(card(page)).toHaveCount(0);
});

test('a calm learner has no clock, and without a clipboard the share text is shown to copy by hand', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  const [me] = await learner(page, ['Calm'], true);
  await page.goto('/spark/bug');
  await expect(lines(page).first()).toBeVisible();
  await expect(page.getByTestId('clock')).toHaveCount(0);
  await lines(page).nth((await key(me)).bugLine).click();
  await expect(page.getByText('You found the bug.')).toBeVisible();
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByText('Copying is not available here.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Text to share' })).toHaveValue(/^North bug #\d+: found it\n/);
});

test('a failed read can be retried, and a 409 at midnight shows the new bug with a note', async ({ page }) => {
  await learner(page);
  let reads = 0;
  await page.route('**/api/play/dailybug', async (route) => {
    reads++;
    if (reads === 1) return route.fulfill({ status: 503, json: { error: 'off' } });
    const res = await route.fetch();
    const body = await res.json();
    // From the third read on, the day has moved on.
    return route.fulfill({ response: res, json: reads >= 3 ? { ...body, number: body.number + 1 } : body });
  });
  await page.goto('/spark/bug');
  await expect(page.getByText(/switched off/)).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: /^Daily bug #\d+$/ })).toBeVisible();
  const before = (await page.getByRole('heading', { name: /^Daily bug #\d+$/ }).textContent()) ?? '';
  await expect(lines(page).first()).toBeVisible();
  await page.route('**/api/play/prompts/*', (route) => {
    const body = route.request().postDataJSON() as { action: string };
    return body.action === 'answer' ? route.fulfill({ status: 409, json: { error: 'A new bug has started.' } }) : route.continue();
  });
  await lines(page).first().click();
  await expect(page.getByText('A new bug has started. Your pick was not counted.')).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Daily bug #\d+$/ })).not.toHaveText(before);
  await shot(page, 'new-day');
});

test('after the midnight 409 a failed re-read is retried through the read, not by sending the answer again', async ({ page }) => {
  await learner(page);
  let reads = 0;
  let answers = 0;
  await page.route('**/api/play/dailybug', async (route) => {
    reads++;
    if (reads === 2) return route.abort(); // the re-read after the 409
    const res = await route.fetch();
    const body = await res.json();
    return route.fulfill({ response: res, json: reads >= 3 ? { ...body, number: body.number + 1 } : body });
  });
  await page.route('**/api/play/prompts/*', (route) => {
    const body = route.request().postDataJSON() as { action: string };
    if (body.action !== 'answer') return route.continue();
    answers++;
    return route.fulfill({ status: 409, json: { error: 'A new bug has started.' } });
  });
  await page.goto('/spark/bug');
  const heading = page.getByRole('heading', { name: /^Daily bug #\d+$/ });
  await expect(lines(page).first()).toBeVisible();
  const before = (await heading.textContent()) ?? '';
  await lines(page).first().click();
  await expect(page.getByText(/Could not load today's bug/)).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('A new bug has started. Your pick was not counted.')).toBeVisible();
  await expect(heading).not.toHaveText(before);
  expect(answers).toBeLessThanOrEqual(2); // the answer and the player's own open-and-answer retry, never a third
});

/** Two accepted friends who solved today's One-Shot, one of them in calm mode, and the learner who has not. */
test('the board ranks friends, hides a calm learner time and marks you', async ({ page }) => {
  const errors = watchErrors(page);
  const [me, ann, ben, cal] = await learner(page, ['Me', 'Ann', 'Ben', 'Cal']);
  await page.goto('/spark/daily');
  await expect(page.getByRole('heading', { name: /^Puzzle #\d+/ })).toBeVisible(); // the page has made today's puzzle
  await db(async (c) => {
    const puzzle = (await c.query(`SELECT id FROM "DailyPuzzle" WHERE kind = 'PREDICT' AND day = (now() AT TIME ZONE 'Asia/Kolkata')::date`)).rows[0].id;
    await c.query(`UPDATE "UserProfile" SET "calmMode" = true WHERE "userId" = $1`, [cal.id]);
    const solved = [
      [ann, 1, 60],
      [ben, 2, 30],
      [cal, 1, 20],
    ] as const;
    for (const [who, tries, secs] of solved) {
      const [lowId, highId] = me.id < who.id ? [me.id, who.id] : [who.id, me.id];
      await c.query(
        `INSERT INTO "Friendship" (id, "lowId", "highId", "requesterId", status, "acceptedAt") VALUES ($1, $2, $3, $4, 'ACCEPTED', now())`,
        [`e2e-fr-${who.id}`, lowId, highId, me.id]
      );
      await c.query(
        `INSERT INTO "DailyPuzzleAttempt" (id, "puzzleId", "userId", variant, guesses, tries, solved, "finishedAt", "createdAt")
         VALUES ($1, $2, $3, 0, '[]', $4, true, now(), now() - make_interval(secs => $5))`,
        [`e2e-at-${who.id}`, puzzle, who.id, tries, secs]
      );
    }
  });
  await page.reload();
  const rows = page.getByRole('list', { name: 'This week with friends' }).getByRole('listitem');
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(0)).toContainText('Ann');
  await expect(rows.nth(0)).toContainText('1 solved');
  await expect(rows.nth(0)).toContainText('1:00');
  await expect(rows.nth(1)).toContainText('Cal');
  await expect(rows.nth(1)).toContainText('Time hidden (calm mode)');
  await expect(rows.nth(1)).not.toContainText(/\d:\d\d/);
  await expect(rows.nth(2)).toContainText('Ben');
  await expect(rows.nth(2)).toContainText('2 tries');
  await expect(rows.nth(2)).toContainText('0:30');
  await expect(rows.nth(3)).toContainText('(You)');
  await expect(rows.nth(3)).toContainText('0 solved');
  await expect(page.getByText('Only you so far')).toHaveCount(0);
  await expect(page.getByText('Ranked by puzzles solved, then tries, then time. Calm mode hides time.')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await shot(page, 'board');
  expect(errors).toEqual([]);
});

test('alone, the board invites friends, and a failed board leaves the puzzle usable', async ({ page }) => {
  await learner(page);
  await page.goto('/spark/daily');
  await expect(page.getByText('Only you so far. Add friends to compare your week.')).toBeVisible();
  await expect(page.getByText('Nobody has solved a puzzle this week yet.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Find friends' })).toHaveAttribute('href', '/perch');
  await shot(page, 'board-alone');

  let down = true;
  await page.route('**/api/play/speedboard', (route) => (down ? route.abort() : route.continue()));
  await page.reload();
  await expect(page.getByRole('alert').filter({ hasText: 'friends board' })).toBeVisible();
  const field = page.getByLabel('What does it print?');
  await field.fill('some guess');
  await field.press('Enter');
  await expect(page.getByText('Guess 1', { exact: true })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await shot(page, 'board-failed');
  down = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Only you so far')).toBeVisible();
});
