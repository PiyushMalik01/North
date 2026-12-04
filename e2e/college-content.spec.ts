import { expect, test, type Page } from '@playwright/test';
import {
  createLearners,
  expectNoSidewaysScroll,
  forgetCollegeContent,
  forgetColleges,
  forgetLearners,
  seedCollege,
  seedCollegeTree,
  seedMember,
  signIn,
  watchErrors,
  type Learner,
} from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
let tags: string[] = [];
test.afterEach(async () => {
  for (const t of tags) {
    await forgetCollegeContent(t);
    await forgetColleges(t);
  }
  await forgetLearners(learners);
  learners = [];
  tags = [];
});
test.describe.configure({ timeout: 120_000 });

/** A teacher of a fresh approved college, signed in. */
async function teacher(page: Page, t: string) {
  tags.push(t);
  learners = await createLearners(t, ['Teja']);
  const college = await seedCollege(t);
  await seedMember(learners[0], college, 'TEACHER');
  await signIn(page, learners[0].email);
  return college;
}

test('a teacher creates a subject with a unit and a topic, publishes it, and it survives a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await teacher(page, tag());
  await page.goto('/huddle/college/content');
  await page.getByRole('button', { name: 'New subject' }).click();
  await page.getByLabel('Name', { exact: true }).fill('E2E Calculus');
  await page.getByLabel('Category', { exact: true }).fill('Mathematics');
  await page.getByLabel('Short slug', { exact: true }).fill('calculus');
  await page.getByLabel('Description', { exact: true }).fill('Limits and derivatives.');
  await page.getByRole('button', { name: 'Create subject' }).click();
  await expect(page.getByRole('heading', { name: 'E2E Calculus' })).toBeVisible();

  await page.getByLabel('New unit name', { exact: true }).fill('Unit 1: Limits');
  await page.getByRole('button', { name: 'Add unit' }).click();
  await expect(page.getByLabel('Unit name', { exact: true })).toHaveValue('Unit 1: Limits');

  await page.getByRole('button', { name: 'Add topic' }).click();
  const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Add topic', exact: true }) });
  await form.getByLabel('Name', { exact: true }).fill('Epsilon and delta');
  await form.getByLabel('Description', { exact: true }).fill('The formal definition of a limit.');
  await form.getByLabel('Unit', { exact: true }).selectOption({ label: 'Unit 1: Limits' });
  await form.getByRole('button', { name: 'Add topic', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit Epsilon and delta', exact: true })).toBeVisible();

  await page.getByRole('switch', { name: 'Not published' }).click();
  await expect(page.getByRole('switch', { name: 'Published', exact: true })).toBeChecked();
  await expectNoSidewaysScroll(page);

  await page.reload();
  await expect(page.getByRole('switch', { name: 'Published', exact: true })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Edit Epsilon and delta', exact: true })).toBeVisible();
  await expect(page.getByLabel('Unit name', { exact: true })).toHaveValue('Unit 1: Limits');
  expect(errors).toEqual([]);
});

test('a learner who is not staff sees the college staff state', async ({ page }) => {
  const errors = watchErrors(page);
  const t = tag();
  tags.push(t);
  learners = await createLearners(t, ['Sana']);
  await seedMember(learners[0], await seedCollege(t), 'STUDENT');
  await signIn(page, learners[0].email);
  await page.goto('/huddle/college/content');
  await expect(page.getByText('This page is for college staff', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New subject' })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('a teacher creates a past paper on the college subject and it appears in the list', async ({ page }) => {
  const errors = watchErrors(page);
  const t = tag();
  const college = await teacher(page, t);
  await seedCollegeTree(college, 'E2E Seeded Subject');
  await page.goto('/huddle/college/content/papers/new');
  await page.getByLabel('Slug', { exact: true }).fill('midterm');
  await page.getByLabel('Subject', { exact: true }).selectOption({ label: 'E2E Seeded Subject' });
  await page.getByLabel('Title', { exact: true }).fill('E2E Midterm 2024');
  await page.getByRole('button', { name: 'Create paper' }).click();
  await expect(page).toHaveURL(/\/huddle\/college\/content\/papers\/[^/]+$/);

  await page.goto('/huddle/college/content');
  await expect(page.getByRole('link', { name: 'E2E Midterm 2024' })).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
