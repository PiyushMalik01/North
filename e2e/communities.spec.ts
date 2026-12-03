import { expect, test, type Page } from '@playwright/test';
import { createLearners, forgetLearners, learnerPage, signIn, type Learner } from './helpers';

// Unique per run, so a crashed run or a parallel one never touches another's rows.
const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  learners = [];
});

/** Below md the rail is folded behind a "Communities" toggle. */
// Several tests sign in two browser sessions.
test.describe.configure({ timeout: 90_000 });

async function openRail(page: Page): Promise<void> {
  const toggle = page.getByRole('button', { name: /^Communities/ });
  if ((await toggle.count()) && (await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
}

async function createCommunity(page: Page, name: string, description: string): Promise<void> {
  await openRail(page);
  await page.getByRole('button', { name: 'New community' }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Description').fill(description);
  await page.getByRole('button', { name: 'Create' }).click();
}

test('a learner creates a community, then finds it by search', async ({ page }) => {
  const t = tag();
  const [owner] = (learners = await createLearners(t, ['Owner']));
  const name = `Orchard ${t}`;
  await signIn(page, owner.email);
  await page.goto('/huddle');

  await createCommunity(page, name, 'Trees and the people who grow them.');
  // Selected: the post box now names it.
  await expect(page.getByRole('button', { name: new RegExp(`start a post in orchard-${t}`) })).toBeVisible();

  await page.reload();
  await openRail(page);
  await expect(page.getByRole('button', { name: new RegExp(`^${name}.*Yours`) })).toBeVisible();

  const search = page.getByLabel('Search communities');
  await search.fill(t);
  await expect(page.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
  await search.fill(`nothing-like-this-${t}`);
  await expect(page.getByText('No communities match')).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(`^${name}`) })).toHaveCount(0);
});

test('a second learner finds the community, joins it and leaves it', async ({ page, browser }) => {
  const t = tag();
  const [owner, guest] = (learners = await createLearners(t, ['Owner', 'Guest']));
  const name = `Orchard ${t}`;
  await signIn(page, owner.email);
  await page.goto('/huddle');
  await createCommunity(page, name, 'Trees and the people who grow them.');
  await expect(page.getByRole('button', { name: new RegExp(`start a post in orchard-${t}`) })).toBeVisible();

  const other = await learnerPage(browser, page, guest.email);
  try {
    await other.goto('/huddle');
    await openRail(other);
    await other.getByLabel('Search communities').fill(t);
    await expect(other.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
    await expect(other.getByRole('button', { name: `Join ${name}` })).toBeVisible();

    await other.getByRole('button', { name: `Join ${name}` }).click();
    await expect(other.getByRole('button', { name: `Leave ${name}` })).toBeVisible();
    await expect(other.getByRole('button', { name: new RegExp(`^${name}.*2$`) })).toBeVisible();

    await other.getByRole('button', { name: `Leave ${name}` }).click();
    await expect(other.getByRole('button', { name: `Join ${name}` })).toBeVisible();
  } finally {
    await other.context().close();
  }
});

test('a second community with the same name in another case shows the error and keeps the text', async ({
  page,
}) => {
  const t = tag();
  const [owner] = (learners = await createLearners(t, ['Owner']));
  const name = `Orchard ${t}`;
  await signIn(page, owner.email);
  await page.goto('/huddle');
  await createCommunity(page, name, 'Trees and the people who grow them.');
  await expect(page.getByRole('button', { name: new RegExp(`start a post in orchard-${t}`) })).toBeVisible();

  const again = name.toUpperCase();
  await createCommunity(page, again, 'Another description.');
  await expect(page.getByRole('alert')).toHaveText('A community with that name already exists');
  await expect(page.getByLabel('Name')).toHaveValue(again);
  await expect(page.getByLabel('Description')).toHaveValue('Another description.');
});
