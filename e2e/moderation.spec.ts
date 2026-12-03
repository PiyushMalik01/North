import { expect, test } from '@playwright/test';
import {
  ADMIN_SESSION,
  createLearners,
  forgetLearners,
  seedAutoReport,
  seedCommunity,
  seedPost,
  socialPoints,
  type Learner,
} from './helpers';

// Unique per run, so a crashed run or a parallel one never touches another's rows.
const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  learners = [];
});

test.use({ storageState: ADMIN_SESSION });
// The admin area has no navigation below md, so the queue is only reachable on the desktop project.
test.beforeEach(({}, testInfo) => test.skip(testInfo.project.name !== 'desktop'));

test('an automatic report shows its label and note, and removing the post costs the author 10 points', async ({
  page,
}) => {
  const t = tag();
  const [author] = (learners = await createLearners(t, ['Alder']));
  const community = await seedCommunity(author, [author], `Orchard ${t}`);
  const postId = await seedPost(community, author, `Cheap watches ${t}`, 'Buy now at a very low price.');
  await seedAutoReport(postId, `Looks like spam ${t}`);
  const before = await socialPoints(author);

  await page.goto('/admin/moderation');
  const card = page.getByRole('article', { name: `Reported post by ${author.name}` });
  await expect(card.getByText('Automatic check')).toBeVisible();
  await expect(card.getByText(`Looks like spam ${t}`)).toBeVisible();

  await card.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Content removed')).toBeVisible();
  await expect(card).toHaveCount(0);

  await page.getByRole('tab', { name: 'Removed' }).click();
  await expect(page.getByRole('article', { name: `Reported post by ${author.name}` })).toBeVisible();
  expect(await socialPoints(author)).toBe(before - 10);
});
