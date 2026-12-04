import { expect, test, type Page } from '@playwright/test';
import {
  createLearners, endChallenge, expectNoSidewaysScroll, forgetCollege, forgetLearners, learnerPage,
  seedCollege, seedMember, signIn, watchErrors, type College, type Learner,
} from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);
test.describe.configure({ timeout: 180_000 });

let learners: Learner[] = [];
let college: College | null = null;
test.afterEach(async () => {
  if (college) await forgetCollege(college);
  await forgetLearners(learners);
  learners = [];
  college = null;
});

const openChallenge = async (page: Page, title: string) => {
  await page.goto('/flare/challenges');
  await page.getByRole('link', { name: new RegExp(title) }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
};

test('post, enter, vote in judging, review, close, and the proof shows on halo', async ({ page, browser }) => {
  const errors = watchErrors(page);
  const t = tag();
  learners = await createLearners(t, ['Boss', 'Ann', 'Bob', 'Out']);
  const [boss, ann, bob, out] = learners;
  college = await seedCollege(t);
  await seedMember(boss, college, 'COLLEGE_ADMIN');
  await seedMember(ann, college);
  await seedMember(bob, college);
  const title = `E2E Challenge ${t}`;

  // The poster posts it for their college.
  await signIn(page, boss.email);
  await page.goto('/flare/challenges');
  await page.getByRole('button', { name: 'Post a challenge' }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Brief').fill('Build a tiny thing and show it working.');
  const close = new Date(Date.now() + 2 * 24 * 3600 * 1000);
  const local = `${close.getFullYear()}-${String(close.getMonth() + 1).padStart(2, '0')}-${String(close.getDate()).padStart(2, '0')}T10:00`;
  await page.getByLabel('Closes').fill(local);
  await page.getByRole('button', { name: 'Post challenge' }).click();
  await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible();

  // Two members enter; one replaces their entry; neither sees the other's.
  const annPage = await learnerPage(browser, page, ann.email);
  await openChallenge(annPage, title);
  await annPage.getByLabel('Repository link').fill('https://example.com/ann-first');
  await annPage.getByRole('button', { name: 'Send my entry' }).click();
  await expect(annPage.getByText('Entry saved.')).toBeVisible();
  await annPage.getByLabel('Repository link').fill('https://example.com/ann-second');
  await annPage.getByRole('button', { name: 'Replace my entry' }).click();
  await expect(annPage.getByText('Entry saved.')).toBeVisible();
  const bobPage = await learnerPage(browser, page, bob.email);
  await openChallenge(bobPage, title);
  await bobPage.getByLabel('Demo link').fill('https://example.com/bob-demo');
  await bobPage.getByRole('button', { name: 'Send my entry' }).click();
  await expect(bobPage.getByText('Entry saved.')).toBeVisible();
  await expect(annPage.getByText('bob-demo')).toHaveCount(0);

  // An outsider cannot see a college challenge at all.
  const outPage = await learnerPage(browser, page, out.email);
  await outPage.goto(`/flare/challenges`);
  await expect(outPage.getByRole('link', { name: new RegExp(title) })).toHaveCount(0);

  // The deadline passes. Judging: a verified member votes on another entry, not their own.
  await endChallenge(title);
  await annPage.reload();
  await expect(annPage.getByText('Entries are closed')).toBeVisible();
  await expect(annPage.getByRole('listitem').filter({ hasText: 'You' })).not.toContainText('Vote');
  const bobRow = annPage.getByRole('listitem').filter({ hasText: 'bob-demo' });
  await bobRow.getByRole('button', { name: 'Vote', exact: true }).click();
  await expect(bobRow.getByRole('button', { name: 'Vote', exact: true, pressed: true })).toBeVisible();
  await expectNoSidewaysScroll(annPage);

  // The poster sees counts, cannot close with undecided entries, then decides and closes.
  await openChallenge(page, title);
  await expect(page.getByText('1 vote', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close judging' })).toBeDisabled();
  await expect(page.getByText('2 entries still need a decision')).toBeVisible();
  const annRow = page.getByRole('listitem').filter({ hasText: 'ann-second' });
  await expect(annRow.getByRole('button', { name: 'Winner', exact: true })).toHaveCount(0);
  await annRow.getByRole('button', { name: 'Accept' }).click();
  await annRow.getByRole('button', { name: 'Winner', exact: true }).click();
  await expect(annRow.getByRole('button', { name: 'Winner', exact: true, pressed: true })).toBeVisible();
  await page.getByRole('listitem').filter({ hasText: 'bob-demo' }).getByRole('button', { name: 'Reject' }).click();
  await expect(page.getByRole('button', { name: 'Close judging' })).toBeEnabled();
  await page.getByRole('button', { name: 'Close judging' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Close judging' }).click();
  await expect(page.getByRole('heading', { name: 'Accepted work' })).toBeVisible();
  await expect(page.getByText('Judging finished')).toBeVisible();
  await expectNoSidewaysScroll(page);

  // The accepted entry is dated proof of work on the entrant's record.
  await annPage.goto('/halo');
  await expect(annPage.getByRole('heading', { name: 'Proof of work' })).toBeVisible();
  await expect(annPage.getByRole('link', { name: title })).toBeVisible();
  await expect(annPage.getByText('Winner', { exact: true })).toBeVisible();
  await expectNoSidewaysScroll(annPage);
  await bobPage.goto('/halo');
  await expect(bobPage.getByText('Nothing yet. Enter a')).toBeVisible();
  for (const p of [annPage, bobPage, outPage]) await p.context().close();
  expect(errors).toEqual([]);
});

test('a student is not offered the poster tools and the list filters by state', async ({ page }) => {
  const errors = watchErrors(page);
  const t = tag();
  [learners[0]] = await createLearners(t, ['Plain']);
  await signIn(page, learners[0].email);
  await page.goto('/flare/challenges');
  await expect(page.getByRole('heading', { name: 'Challenges' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Post a challenge' })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Judging' }).click();
  await expect(page.getByRole('tab', { name: 'Judging', selected: true })).toBeVisible();
  await page.goto('/flare/challenges/no-such-challenge');
  await expect(page.getByText('This challenge does not exist')).toBeVisible();
  // The one expected failure: the missing challenge answers 404.
  expect(errors).toHaveLength(1);
  expect(errors[0]).toContain('404');
});
