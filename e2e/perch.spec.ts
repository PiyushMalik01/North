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
  await expect(board(page).locator('li, p').first()).toBeVisible();
  await shot(page, info, 'everyone');
  await tab(page, 'College').click();
  await expect(board(page).locator('li, p').first()).toBeVisible();
  await shot(page, info, 'college');
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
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
  await expect(board(page).getByText(/Nobody is on this board yet|You/).first()).toBeVisible();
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
    await shot(other, info, 'accept-confirm');
    await sure(other, 'Accept');
    await expect(other.getByRole('button', { name: `Remove ${a.name}` })).toBeVisible();
    await expect(board(other).getByText(a.name)).toBeVisible();

    await page.reload();
    await expect(board(page).getByText(b.name)).toBeVisible();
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
