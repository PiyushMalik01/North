import { Client } from 'pg';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { createLearners, expectNoSidewaysScroll, forgetLearners, learnerPage, signIn, STUDENT_EMAIL, watchErrors, type Learner } from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  learners = [];
});
test.describe.configure({ timeout: 120_000 });

async function shot(page: Page, info: TestInfo, state: string): Promise<void> {
  await page.screenshot({ path: `test-results/perch/${info.project.name}-${state}.png`, fullPage: true });
}

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
const board = (page: Page) => page.getByRole('heading', { name: 'Standings' }).locator('xpath=ancestor::section[1]');
const list = (page: Page) => board(page).getByRole('list', { name: /ranked/ });
/** Something real to look at on a board whose contents we do not control: the ranked list, or one of the plain notices. */
const settled = (page: Page) =>
  list(page).or(board(page).getByText(/Nobody is on this board yet|Add your college|only lists people/)).first();
const pairOf = (a: string, b: string) => (a < b ? [a, b] : [b, a]);

async function sql(run: (db: Client) => Promise<void>): Promise<void> {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    await run(db);
  } finally {
    await db.end();
  }
}

/** An accepted friendship, optionally an active duo, or a duo invite from `inviter`. */
async function befriend(a: Learner, b: Learner, duo?: 'active' | Learner): Promise<void> {
  const [low, high] = pairOf(a.id, b.id);
  await sql(async (db) => {
    await db.query(
      `INSERT INTO "Friendship" (id, "lowId", "highId", "requesterId", status, "acceptedAt", "duoSince", "duoInvitedBy")
       VALUES ($1, $2, $3, $4, 'ACCEPTED', now(), $5, $6)`,
      [`e2e-fr-${a.id}-${b.id}`, low, high, a.id, duo === 'active' ? new Date() : null, duo && duo !== 'active' ? duo.id : null]
    );
  });
}

/** After the dialog's fade-in has finished, so a screenshot shows it settled. */
async function settledDialog(page: Page): Promise<void> {
  await page.getByRole('dialog').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
}

const sure = (page: Page, name: string) => page.getByRole('dialog').getByRole('button', { name, exact: true }).click();

test('the three boards load for the seeded student, and the pills switch the board', async ({ page }, info) => {
  const errors = watchErrors(page);
  await signIn(page, STUDENT_EMAIL);
  await page.goto('/perch');
  await expect(board(page).getByText('You', { exact: true }).first()).toBeVisible();
  await expect(board(page).getByText('Points this week').first()).toBeVisible();
  await shot(page, info, 'friends');

  await tab(page, 'Consistency').click();
  await tab(page, 'All time').click();
  await expect(board(page).getByText(/Longest streak/).first()).toBeVisible();
  await tab(page, 'Contribution').click();
  await expect(board(page).getByText('Contribution points').first()).toBeVisible();
  await tab(page, 'Mastery').click();
  await expect(board(page).getByText('Aura').first()).toBeVisible();

  await tab(page, 'Everyone').click();
  await expect(settled(page)).toBeVisible();
  await shot(page, info, 'everyone');
  await tab(page, 'College').click();
  await expect(settled(page)).toBeVisible();
  await shot(page, info, 'college');
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('pill rows follow the tabs keyboard pattern and keep a 44px hit area', async ({ page }) => {
  await signIn(page, STUDENT_EMAIL);
  await page.goto('/perch');
  const scopes = page.getByRole('tablist', { name: 'Who to compare with' }).getByRole('tab');
  const first = scopes.first();
  const last = scopes.last();
  expect(await scopes.evaluateAll((els) => els.filter((e) => e.tabIndex === 0).length)).toBe(1);
  await first.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(last).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(first).toBeFocused();
  await page.keyboard.press('End');
  await expect(last).toBeFocused();
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();
  const hit = await first.evaluate((el) => parseFloat(getComputedStyle(el, '::after').height));
  expect(hit).toBeGreaterThanOrEqual(44);
  // The larger hit area must not make the row taller or scroll it up and down.
  const list = page.getByRole('tablist', { name: 'Who to compare with' });
  const box = await list.evaluate((el) => {
    const tab = el.querySelector('[role="tab"]')!;
    const at = tab.getBoundingClientRect();
    return {
      grew: el.parentElement!.getBoundingClientRect().height - at.height,
      scrolls: el.scrollHeight - el.clientHeight,
      // A tap just above the pill still lands on it: the overlay is not clipped.
      above: document.elementFromPoint(at.left + at.width / 2, at.top - 3)?.closest('[role="tab"]') === tab,
    };
  });
  expect(Math.abs(box.grew)).toBeLessThan(1);
  expect(box.scrolls).toBeLessThanOrEqual(0);
  expect(box.above).toBe(true);
});

test('a new learner sees the alone, no college and not opted in states', async ({ page }, info) => {
  const errors = watchErrors(page);
  learners = await createLearners(tag(), ["Solo"]);
  await signIn(page, learners[0].email);
  await page.goto('/perch');
  await expect(board(page).getByText(/only one here/)).toBeVisible();
  await expect(page.getByText('No friends yet')).toBeVisible();
  await expect(page.getByText('No duo streaks yet')).toBeVisible();
  await shot(page, info, 'alone');
  await tab(page, 'College').click();
  await expect(board(page).getByText(/Add your college to your profile/)).toBeVisible();
  await expect(board(page).getByRole('link', { name: 'settings' })).toBeVisible();
  await shot(page, info, 'no-college');
  await tab(page, 'Everyone').click();
  await expect(board(page).getByText(/only lists people who chose to appear/)).toBeVisible();
  // Still shown, with the notice above it: either other people's rows or the plain empty line.
  await expect(list(page).or(board(page).getByText('Nobody is on this board yet.')).first()).toBeVisible();
  await expect(board(page).getByRole('listitem').filter({ hasText: 'You' })).toHaveCount(0);
  await shot(page, info, 'not-opted-in');
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('friend request, accept, both on the friends board, a duo, then remove', async ({ page, browser }, info) => {
  const errors = watchErrors(page);
  const [a, b] = (learners = await createLearners(tag(), ['Alder', 'Birch']));
  await signIn(page, a.email);
  await page.goto('/perch');
  await page.getByLabel('Add a friend').fill(b.name);
  await page.getByRole('button', { name: `Add ${b.name}` }).click();
  await expect(page.getByText('Requested')).toBeVisible();
  await expect(page.getByRole('button', { name: `Cancel request to ${b.name}` })).toBeVisible();
  await shot(page, info, 'requested');

  const other = await learnerPage(browser, page, b.email);
  try {
    await other.goto('/perch');
    await other.getByRole('button', { name: `Accept ${a.name}` }).click();
    // The learner is told, before confirming, who sees what.
    await expect(other.getByRole('dialog')).toContainText('rank, score and streak');
    await settledDialog(other);
    await shot(other, info, 'accept-confirm');
    await sure(other, 'Accept');
    await expect(other.getByRole('button', { name: `Remove ${a.name}` })).toBeVisible();
    await expect(list(other).getByRole('listitem').filter({ hasText: a.name })).toBeVisible();

    await page.reload();
    await expect(list(page).getByRole('listitem').filter({ hasText: b.name })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await shot(page, info, 'friends-board');

    // Duo: A asks, B accepts, both see it.
    await page.getByRole('button', { name: `Invite ${b.name} to a duo streak` }).click();
    await expect(page.getByText('has been asked to a duo streak')).toBeVisible();
    await other.reload();
    await other.getByRole('button', { name: `Accept the duo with ${a.name}` }).click();
    await expect(other.getByText('Neither of you has played today.')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Neither of you has played today.')).toBeVisible();
    await shot(page, info, 'duo');
    await page.getByRole('button', { name: `End the duo with ${b.name}` }).click();
    await sure(page, 'End duo');
    await expect(page.getByText('No duo streaks yet')).toBeVisible();

    await page.getByRole('button', { name: `Remove ${b.name}` }).click();
    await sure(page, 'Remove');
    await expect(page.getByText('No friends yet')).toBeVisible();
    await expect(board(page).getByText(b.name)).toHaveCount(0);
  } finally {
    await other.context().close();
  }
  expect(errors).toEqual([]);
});

test('decline an incoming request and cancel an outgoing one', async ({ page, browser }) => {
  const errors = watchErrors(page);
  const [a, b, c] = (learners = await createLearners(tag(), ['Alder', 'Birch', 'Cedar']));
  await signIn(page, a.email);
  await page.goto('/perch');
  for (const who of [b, c]) {
    await page.getByLabel('Add a friend').fill(who.name);
    await page.getByRole('button', { name: `Add ${who.name}` }).click();
    await expect(page.getByRole('button', { name: `Cancel request to ${who.name}` })).toBeVisible();
    await page.getByLabel('Add a friend').fill('');
  }
  await page.getByRole('button', { name: `Cancel request to ${b.name}` }).click();
  await expect(page.getByRole('button', { name: `Cancel request to ${b.name}` })).toHaveCount(0);
  await expect(page.getByRole('button', { name: `Cancel request to ${c.name}` })).toBeVisible();

  const other = await learnerPage(browser, page, c.email);
  try {
    await other.goto('/perch');
    await other.getByRole('button', { name: `Decline ${a.name}` }).click();
    await expect(other.getByRole('button', { name: `Decline ${a.name}` })).toHaveCount(0);
    await expect(other.getByText('No friends yet')).toBeVisible();
  } finally {
    await other.context().close();
  }
  expect(errors).toEqual([]);
});

test('a refused duo shows the server message, and the next write clears it', async ({ page }, info) => {
  const errors = watchErrors(page);
  const [a, b, c, d, e] = (learners = await createLearners(tag(), ['Alder', 'Birch', 'Cedar', 'Dune', 'Ember']));
  // A already has three active duos, and B asked A for a fourth.
  for (const x of [c, d, e]) await befriend(a, x, 'active');
  await befriend(a, b, b);
  await signIn(page, a.email);
  await page.goto('/perch');
  await page.getByRole('button', { name: `Accept the duo with ${b.name}` }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'This streak cannot start right now' })).toBeVisible();
  await shot(page, info, 'duo-refused');
  await page.getByRole('button', { name: `Decline the duo with ${b.name}` }).click();
  await expect(page.getByText('This streak cannot start right now')).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  // The refused accept is a 409 the browser logs on purpose.
  expect(errors.filter((e) => !e.includes('409'))).toEqual([]);
});

test('college and everyone boards list two opted-in learners from one college in order', async ({ page }, info) => {
  const errors = watchErrors(page);
  const t = tag();
  const [x, y] = (learners = await createLearners(t, ['Xenon', 'Yarrow']));
  await sql(async (db) => {
    for (const [l, best] of [[x, 7], [y, 3]] as const) {
      await db.query('UPDATE "User" SET college = $2 WHERE id = $1', [l.id, `E2E College ${t}`]);
      await db.query('UPDATE "UserProfile" SET "leaderboardOptIn" = true, "longestStreak" = $2 WHERE "userId" = $1', [l.id, best]);
    }
  });
  await signIn(page, x.email);
  await page.goto('/perch');
  await tab(page, 'Consistency').click();
  await tab(page, 'All time').click();
  for (const scope of ['College', 'Everyone']) {
    await tab(page, scope).click();
    const rows = list(page).getByRole('listitem');
    await expect(rows.filter({ hasText: y.name })).toBeVisible();
    const names = await rows.allInnerTexts();
    const at = (n: string) => names.findIndex((r) => r.includes(n));
    expect(at(x.name), `${scope}: higher streak first`).toBeLessThan(at(y.name));
    await expect(board(page).getByText(/only lists people who chose/)).toHaveCount(0);
    await shot(page, info, `opted-in-${scope.toLowerCase()}`);
  }
  await expect(board(page).getByText(`E2E College ${t}`)).toHaveCount(0);
  await tab(page, 'College').click();
  await expect(board(page).getByText(`College on your profile (unverified): E2E College ${t}`)).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
