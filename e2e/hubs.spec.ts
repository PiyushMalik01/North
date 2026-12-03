import { expect, test, type Page } from '@playwright/test';
import { createLearners, forgetLearners, learnerPage, signIn, type Learner } from './helpers';

// Unique per run, so a crashed run or a parallel one never touches another's rows.
const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  learners = [];
});

// Two or three browsers, several round trips each.
test.describe.configure({ timeout: 90_000 });

const hubCard = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(`^${title}`) });
const row = (page: Page, who: Learner) => page.getByRole('listitem', { name: who.name });

async function openHub(page: Page, title: string): Promise<void> {
  await page.goto('/huddle/flock');
  await hubCard(page, title).click();
  await expect(page.getByRole('region', { name: 'Progress board' })).toBeVisible();
}

/** Creates the hub from the empty list and lands on its board. */
async function createHub(page: Page, title: string, others: Learner[], share = true): Promise<void> {
  await page.goto('/huddle/flock');
  await page.getByRole('button', { name: 'New hub' }).first().click();
  for (const p of others) {
    await page.getByLabel('Find people').fill(p.name);
    await page.getByRole('checkbox', { name: p.name }).check();
  }
  await page.getByLabel('Group name').fill(title);
  const sharing = page.getByRole('checkbox', { name: /Share my progress/ });
  await expect(sharing).toBeChecked();
  if (!share) await sharing.uncheck();
  await page.getByRole('button', { name: 'Create hub' }).click();
  await expect(page.getByRole('region', { name: 'Progress board' })).toBeVisible();
}

test('a hub shares A by default and B once B turns sharing on', async ({ page, browser }) => {
  const t = tag();
  const [a, b] = (learners = await createLearners(t, ['Alder', 'Birch']));
  const title = `Study ${t}`;
  await signIn(page, a.email);
  await createHub(page, title, [b]);
  await expect(row(page, a).getByText('This week', { exact: true })).toBeVisible();
  await expect(row(page, b).getByText('Keeps progress private')).toBeVisible();

  const other = await learnerPage(browser, page, b.email);
  try {
    await openHub(other, title);
    await expect(row(other, b).getByText('Keeps progress private')).toBeVisible();
    // The switch flips at once; wait for the server before A reads the board.
    const saved = other.waitForResponse((r) => r.url().endsWith('/sharing') && r.request().method() !== 'GET');
    await other.getByRole('switch', { name: /Share my progress/ }).click();
    expect((await saved).ok()).toBe(true);
    await expect(row(other, b).getByText('This week', { exact: true })).toBeVisible();

    await openHub(page, title);
    await expect(row(page, b).getByText('This week', { exact: true })).toBeVisible();
    await expect(row(page, b).getByText('Keeps progress private')).toHaveCount(0);
  } finally {
    await other.context().close();
  }
});

test('the owner removes a member, then leaves the hub', async ({ page, browser }) => {
  const t = tag();
  const [a, b, c] = (learners = await createLearners(t, ['Alder', 'Birch', 'Cedar']));
  const title = `Study ${t}`;
  await signIn(page, a.email);
  await createHub(page, title, [b, c]);

  const other = await learnerPage(browser, page, b.email);
  try {
    await other.goto('/huddle/flock');
    await expect(hubCard(other, title)).toBeVisible();

    await page.getByRole('region', { name: 'Members' }).getByRole('button', { name: `Remove ${b.name}` }).click();
    await expect(page.getByRole('region', { name: 'Members' }).getByRole('button', { name: `Remove ${b.name}` })).toHaveCount(0);
    await other.reload();
    await expect(other.getByText('No hubs yet')).toBeVisible();

    await page.getByRole('button', { name: 'Leave hub' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Leave hub' }).click();
    await expect(page.getByRole('heading', { name: 'Your hubs' })).toBeVisible();
    await expect(hubCard(page, title)).toHaveCount(0);
    await page.reload();
    await expect(page.getByText('No hubs yet')).toBeVisible();
  } finally {
    await other.context().close();
  }
});
