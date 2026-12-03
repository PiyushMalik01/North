import { expect, test, type Page } from '@playwright/test';
import {
  createLearners,
  forgetLearners,
  learnerPage,
  seedCommunity,
  seedComment,
  seedPost,
  signIn,
  type Learner,
} from './helpers';

// Unique per run, so a crashed run or a parallel one never touches another's rows.
const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  learners = [];
});

// Two browsers, several round trips each.
test.describe.configure({ timeout: 90_000 });

const authorPoints = (page: Page) => page.getByRole('article').first();

/** Fill the one open composer and send it. `kind` is the submit button's label. */
async function send(page: Page, placeholder: string, kind: 'comment' | 'reply', text: string): Promise<void> {
  await page.getByRole('textbox', { name: placeholder }).fill(text);
  // The comment shows at once; wait until the server has it before another browser reads it.
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/huddle/comments') && r.request().method() === 'POST');
  await page.getByRole('button', { name: kind, exact: true }).click();
  expect((await saved).ok()).toBe(true);
  await expect(page.getByText(text)).toBeVisible();
}

test('three levels of replies show under their parents', async ({ page, browser }) => {
  const t = tag();
  const [a, b] = (learners = await createLearners(t, ['Alder', 'Birch']));
  const name = `Orchard ${t}`;
  await seedCommunity(a, [a, b], name);
  await signIn(page, a.email);
  await page.goto('/huddle');

  // A posts in the community: the rail is folded below md.
  const toggle = page.getByRole('button', { name: /^Communities/ });
  if (await toggle.isVisible()) await toggle.click();
  await page.getByLabel('Search communities').fill(t);
  await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
  await page.getByRole('button', { name: new RegExp(`start a post in orchard-${t}`) }).click();
  await page.getByRole('textbox', { name: 'title' }).fill(`Pruning ${t}`);
  await page.getByRole('textbox', { name: 'say something' }).fill('When do you prune apple trees?');
  await page.getByRole('button', { name: 'post', exact: true }).click();
  await page.getByRole('link', { name: `Pruning ${t} When do you prune apple trees?` }).click();
  await page.waitForURL(/\/huddle\/post\//);
  const postUrl = page.url();

  const other = await learnerPage(browser, page, b.email);
  try {
    await other.goto(postUrl);
    await send(other, 'add a comment', 'comment', `first ${t}`);

    await page.reload();
    await page.getByRole('button', { name: `Reply to ${b.name}` }).click();
    await send(page, 'reply', 'reply', `second ${t}`);

    await other.reload();
    await other.getByRole('button', { name: `Reply to ${a.name}` }).click();
    await send(other, 'reply', 'reply', `third ${t}`);

    // Saved, not just shown: a fresh load of the post has all three, each indented under the one before.
    await page.reload();
    const x: number[] = [];
    for (const text of ['first', 'second', 'third']) {
      const line = page.getByText(`${text} ${t}`);
      await expect(line).toBeVisible();
      x.push((await line.boundingBox())!.x);
    }
    expect(x[1]).toBeGreaterThan(x[0]);
    expect(x[2]).toBeGreaterThan(x[1]);
  } finally {
    await other.context().close();
  }
});

test('an upvote gives the author 1 point and a Helpful award 5 more', async ({ page, browser }) => {
  const t = tag();
  const [a, b] = (learners = await createLearners(t, ['Alder', 'Birch']));
  const community = await seedCommunity(a, [a, b], `Orchard ${t}`);
  const postId = await seedPost(community, a, `Pruning ${t}`, 'When do you prune apple trees?');
  await seedComment(postId, a, `Winter ${t}`);
  await signIn(page, a.email);
  await page.goto(`/huddle/post/${postId}`);
  await expect(authorPoints(page)).toContainText(/· 0 pts/);

  const other = await learnerPage(browser, page, b.email);
  try {
    await other.goto(`/huddle/post/${postId}`);
    const voted = other.waitForResponse((r) => r.url().includes('/api/huddle/vote') && r.ok());
    await other.getByRole('article').first().getByRole('button', { name: 'Upvote' }).click();
    await voted;

    await page.reload();
    await expect(authorPoints(page)).toContainText(/· 1 pts/);

    // Three awards a day: the menu on the comment counts down after one is given on the post.
    const trigger = (n: number) => other.getByRole('button', { name: new RegExp(`^Award.*${n} left today`) });
    await expect(trigger(3)).toHaveCount(2);
    await other.getByRole('article').first().getByRole('button', { name: /^Award/ }).click();
    const given = other.waitForResponse((r) => r.url().endsWith('/api/huddle/award') && r.request().method() === 'POST');
    await other.getByRole('menuitem', { name: 'Helpful' }).click();
    expect((await given).status()).toBe(201);
    await expect(other.getByRole('list', { name: 'Awards received' }).getByText('Helpful 1')).toBeVisible();
    await expect(other.getByText('You gave: Helpful')).toBeVisible();
    await expect(trigger(2)).toBeVisible();
    await trigger(2).click();
    await expect(other.getByText('2 of 3 awards left today')).toBeVisible();

    await page.reload();
    await expect(authorPoints(page)).toContainText(/· 6 pts/);
  } finally {
    await other.context().close();
  }
});

test('an author has no Award control on their own post', async ({ page, browser }) => {
  const t = tag();
  const [a, b] = (learners = await createLearners(t, ['Alder', 'Birch']));
  const community = await seedCommunity(a, [a, b], `Orchard ${t}`);
  const postId = await seedPost(community, a, `Pruning ${t}`, 'When do you prune apple trees?');
  await signIn(page, a.email);
  // The control stays hidden until the signed-in user has loaded, so wait for that answer before trusting "none".
  const me = page.waitForResponse((r) => r.url().includes('/api/huddle/me') && r.ok());
  await page.goto(`/huddle/post/${postId}`);
  await me;
  await expect(page.getByRole('heading', { name: `Pruning ${t}` })).toBeVisible();
  // Look for it on B's page first to know it can appear.
  const other = await learnerPage(browser, page, b.email);
  try {
    await other.goto(`/huddle/post/${postId}`);
    await expect(other.getByRole('button', { name: /^Award/ })).toBeVisible();
  } finally {
    await other.context().close();
  }
  await expect(page.getByRole('button', { name: /^Award/ })).toHaveCount(0);
});
