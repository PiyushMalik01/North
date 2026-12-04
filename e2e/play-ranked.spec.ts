import { expect, test, type Page } from '@playwright/test';
import { Client } from 'pg';
import {
  createLearners,
  expectNoSidewaysScroll,
  forgetLearners,
  forgetPractice,
  seedPractice,
  signIn,
  watchErrors,
  type Learner,
} from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);
const SHOTS = 'test-results/ranked';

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
test.afterEach(async () => {
  await forgetLearners(learners);
  await forgetPractice(learners);
  learners = [];
});

const shot = (page: Page, name: string) => page.screenshot({ path: `${SHOTS}/${name}-${page.viewportSize()?.width}.png`, fullPage: true });
const card = (page: Page) => page.getByRole('group', { name: 'Current card', exact: true });
const verdict = (page: Page) => page.getByRole('status').filter({ hasText: /^(Right|Not quite)/ });

/** The correct option number of each of the learner's ten stored questions, in play order. */
async function answerKeys(learner: Learner): Promise<number[]> {
  return db(async (c) => {
    const { rows } = await c.query<{ idx: number }>(
      `SELECT (p.answer->>'index')::int AS idx
         FROM "RankedEntry" e, unnest(e."promptIds") WITH ORDINALITY AS u(id, n)
         JOIN "PlayPrompt" p ON p.id = u.id
        WHERE e."userId" = $1 ORDER BY u.n`,
      [learner.id]
    );
    return rows.map((r) => r.idx);
  });
}

async function startSet(page: Page, predicted: number) {
  await page.goto('/spark/ranked');
  await page.getByRole('slider').fill(String(predicted));
  await page.getByRole('button', { name: 'Start the set' }).click();
  await expect(page.getByText('The prediction cannot be changed and the set cannot be restarted.', { exact: false })).toBeVisible();
  await shot(page, 'confirm');
  await page.getByRole('button', { name: `Yes, call ${predicted} and start` }).click();
}

test('a learner calls a shot, plays ten questions, resumes after a reload and sees the result', async ({ page }) => {
  const errors = watchErrors(page);
  const [l] = (learners = await createLearners(tag(), ['Ranker']));
  await seedPractice(l, 12);
  await signIn(page, l.email);

  await page.goto('/spark/ranked');
  await expect(page.getByRole('heading', { name: 'Call your shot' })).toBeVisible();
  await expect(page.getByText('No XP: it moves your rank, not your points.')).toBeVisible();
  await expect(page.getByText('Your tier: Silver. Your rating: 1000.')).toBeVisible();
  await expect(page.getByText('No tiers to show yet.', { exact: false })).toBeVisible();
  // No question is named or hinted at before the start.
  await expect(page.getByText('Practice question')).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shot(page, 'open');

  await startSet(page, 70);
  await expect(page.getByText('Question 1 of 10')).toBeVisible();
  await expect(page.getByText('You called 70.', { exact: false })).toBeVisible();
  await expect(page.getByTestId('clock')).toHaveCount(0);
  const keys = await answerKeys(l);
  expect(keys).toHaveLength(10);

  // Seven right, three wrong: a score of 70.
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(`Question ${i + 1} of 10`)).toBeVisible();
    await expect(card(page)).toBeVisible();
    if (i === 0) await shot(page, 'question');
    const right = keys[i] + 1;
    await page.keyboard.press(String(i < 7 ? right : (right % 4) + 1));
    await expect(verdict(page)).toBeVisible();
    // A ranked answer pays nothing and says so, with no practice-cap line.
    await expect(page.getByText(/Practice today/)).toHaveCount(0);
    if (i === 0) await shot(page, 'verdict');
    if (i === 4) {
      await page.reload();
      await expect(page.getByText('Question 6 of 10')).toBeVisible();
      continue;
    }
    await page.keyboard.press('Enter');
  }
  await expect(page.getByRole('heading', { name: 'Your set is done' })).toBeVisible();
  await expect(page.getByText('Called it', { exact: true })).toBeVisible();
  const done = page.getByRole('heading', { name: 'Your set is done' }).locator('..');
  await expect(done).toContainText(/70\s*of 100\s*your score/i);
  await expect(done).toContainText(/70\s*of 100\s*you called/i);
  await expect(done).toContainText(/moved by \+\d+/);
  await expect(done).toContainText(/Rating \d+, tier Silver/);
  const week = (await (await page.request.get('/api/play/ranked')).json()).week as string;
  const [y, m, d] = week.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 7)).toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
  await expect(page.getByText(`Your next set opens on ${next}.`)).toBeVisible();
  await expectNoSidewaysScroll(page);
  await shot(page, 'done');

  // A second visit still shows done and offers no restart.
  await page.goto('/spark/ranked');
  await expect(page.getByRole('heading', { name: 'Your set is done' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start the set' })).toHaveCount(0);
  await expect(page.getByRole('slider')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a learner with too few practice questions is told before predicting', async ({ page }) => {
  const [l] = (learners = await createLearners(tag(), ['Fewq']));
  await seedPractice(l, 3);
  await signIn(page, l.email);
  await page.goto('/spark/ranked');
  await expect(page.getByText('Not enough practice questions yet')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the skill map' })).toBeVisible();
  await expect(page.getByRole('slider')).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shot(page, 'too-few');

  // If the count was wrong, the start's own 409 is still shown the same way.
  await page.route('**/api/play/ranked', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    const res = await route.fetch();
    return route.fulfill({ response: res, json: { ...(await res.json()), canStart: true } });
  });
  await page.reload();
  await startSet(page, 40);
  await expect(page.getByText('Not enough practice questions yet')).toBeVisible();
  await expect(page.getByText('Question 1 of 10')).toHaveCount(0);
});

test('an answer after the set was finished elsewhere shows the finished set and a note', async ({ page }) => {
  const [l] = (learners = await createLearners(tag(), ['Twin']));
  await seedPractice(l, 12);
  await signIn(page, l.email);
  await startSet(page, 30);
  await expect(card(page)).toBeVisible();
  await db((c) =>
    c.query(
      `UPDATE "RankedEntry" SET score = 0, "ratingAfter" = "ratingBefore", "finishedAt" = now() WHERE "userId" = $1`,
      [l.id]
    )
  );
  await page.keyboard.press('1');
  await expect(page.getByText('This set is already finished.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your set is done' })).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test('a friend with a finished set shows a tier and nothing else', async ({ page }) => {
  const [me, friend] = (learners = await createLearners(tag(), ['Mine', 'Pal']));
  await db(async (c) => {
    const [low, high] = [me.id, friend.id].sort();
    await c.query(
      `INSERT INTO "Friendship" (id, "lowId", "highId", "requesterId", status, "acceptedAt") VALUES ($1, $2, $3, $2, 'ACCEPTED', now())`,
      [`e2e-fr-${me.id}`, low, high]
    );
    await c.query(
      `INSERT INTO "RankedEntry" (id, "userId", week, predicted, "promptIds", "ratingBefore", "ratingAfter", score, "finishedAt")
       VALUES ($1, $2, (now() + interval '5 hours 30 minutes')::date - ((extract(isodow from now() + interval '5 hours 30 minutes')::int) - 1), 50, '{}', 1190, 1234, 50, now())`,
      [`e2e-re-${friend.id}`, friend.id]
    );
  });
  await signIn(page, me.email);
  await page.goto('/spark/ranked');
  const row = page.getByRole('listitem').filter({ hasText: friend.name });
  await expect(row).toContainText('Gold');
  await expect(page.getByText('1234')).toHaveCount(0);
  await expect(page.getByText('No tiers to show yet.', { exact: false })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shot(page, 'friends');
});

test('the run panel lists four steps, ticks one, and a failed read leaves the dashboard working', async ({ page }) => {
  const [l] = (learners = await createLearners(tag(), ['Runner']));
  await signIn(page, l.email);
  const panel = page.getByRole('heading', { name: "Today's run" }).locator('..');
  const steps = ['Recall what is due', 'One lesson with its checkpoint', 'One coding rep', 'Explain it in your own words'];

  await page.goto('/dashboard');
  await expect(page.getByText('Runs this week: 0')).toBeVisible();
  for (const s of steps) await expect(panel.getByRole('link', { name: new RegExp(s) })).toBeVisible();
  await expect(panel.getByRole('link', { name: /Explain it in your own words.*To do/ })).toBeVisible();
  await expect(panel.getByText('Finish three of the four steps', { exact: false })).toBeVisible();
  await shot(page, 'run-new');

  await db((c) =>
    c.query(`INSERT INTO "ActivityLog" (id, "userId", action) VALUES ($1, $2, 'lesson.explain')`, [`e2e-log-${l.id}`, l.id])
  );
  await page.reload();
  await expect(panel.getByRole('link', { name: /Explain it in your own words.*Done/ })).toBeVisible();
  await expect(panel.getByRole('link', { name: /One coding rep.*To do/ })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await shot(page, 'run-ticked');

  // A failed read hides nothing else, and Try again recovers.
  await page.route('**/api/play/run', (route) => route.abort());
  await page.reload();
  await expect(page.getByRole('alert').filter({ hasText: "Today's run did not load" })).toBeVisible();
  await expect(page.getByRole('heading', { name: "Today's practice" })).toBeVisible();
  await shot(page, 'run-failed');
  await page.unroute('**/api/play/run');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(panel.getByRole('link', { name: /Explain it in your own words.*Done/ })).toBeVisible();
});
