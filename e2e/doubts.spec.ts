import { expect, test, type Page } from '@playwright/test';
import {
  createLearners,
  expectNoSidewaysScroll,
  forgetColleges,
  forgetLearners,
  learnerPage,
  seedCollege,
  seedMember,
  signIn,
  watchErrors,
  type Learner,
} from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
let tags: string[] = [];
test.afterEach(async () => {
  for (const t of tags) await forgetColleges(t);
  await forgetLearners(learners);
  learners = [];
  tags = [];
});
test.describe.configure({ timeout: 120_000 });

const sure = (page: Page, name: string) => page.getByRole('dialog').getByRole('button', { name, exact: true }).click();

test('a learner with no college is sent to join one', async ({ page }) => {
  const t = tag();
  learners = await createLearners(t, ['Farah']);
  await signIn(page, learners[0].email);
  await page.goto('/huddle/doubts');
  await expect(page.getByText('Doubts belong to a college')).toBeVisible();
  await page.getByRole('link', { name: 'Go to your college' }).click();
  await expect(page).toHaveURL(/\/huddle\/college$/);
});

test('ask, answer, mark helpful, and the mentor board shows 5', async ({ page, browser }) => {
  const errors = watchErrors(page);
  const t = tag();
  tags.push(t);
  learners = await createLearners(t, ['Gita', 'Hari']);
  const [asker, teacher] = learners;
  const college = await seedCollege(t);
  await seedMember(asker, college, 'STUDENT');
  await seedMember(teacher, college, 'TEACHER');

  await signIn(page, asker.email);
  await page.goto('/huddle/doubts');
  const title = `Why does ${t} recursion overflow the stack in a really long sentence`;
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('What are you stuck on?').fill('My function calls itself without a base case. What should I check first?');
  await page.getByRole('button', { name: 'Post doubt' }).click();
  await expect(page).toHaveURL(/\/huddle\/doubts\/[\w-]+$/);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.getByText('No answers yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete doubt' })).toBeVisible();
  await expectNoSidewaysScroll(page);
  const doubtUrl = page.url();

  const teacherPage = await learnerPage(browser, page, teacher.email);
  await teacherPage.goto('/huddle/doubts');
  await teacherPage.getByRole('link', { name: new RegExp(`recursion overflow`) }).click();
  await teacherPage.getByLabel('Your answer').fill('Add a base case that returns without recursing.');
  await teacherPage.getByRole('button', { name: 'Post answer' }).click();
  await expect(teacherPage.getByText('Add a base case that returns without recursing.')).toBeVisible();
  await teacherPage.getByRole('button', { name: 'Edit', exact: true }).click();
  await teacherPage.getByLabel('Edit your answer').fill('Add a base case, then check each call shrinks the input.');
  await teacherPage.getByRole('button', { name: 'Save answer' }).click();
  await expect(teacherPage.getByText('then check each call shrinks the input.')).toBeVisible();
  await expectNoSidewaysScroll(teacherPage);

  await page.reload();
  await expect(page.getByText('1 answer')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete doubt' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Mark helpful' }).click();
  await expect(page.getByRole('dialog')).toContainText('final');
  await expect(page.getByRole('dialog')).toContainText('5 mentor points');
  await sure(page, 'Mark helpful');
  await expect(page.getByText('Marked helpful')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark helpful' })).toHaveCount(0);
  expect(page.url()).toBe(doubtUrl);

  await teacherPage.goto('/huddle/college');
  await expect(teacherPage.getByRole('list', { name: 'Mentors' }).getByText('5 pts')).toBeVisible();
  await teacherPage.context().close();
  expect(errors).toEqual([]);
});

test('the asker can delete an unanswered doubt, and filters narrow the list', async ({ page }) => {
  const t = tag();
  tags.push(t);
  learners = await createLearners(t, ['Ila']);
  const college = await seedCollege(t);
  await seedMember(learners[0], college, 'STUDENT');
  await signIn(page, learners[0].email);
  await page.goto('/huddle/doubts');
  await page.getByLabel('Title').fill(`Short question ${t}`);
  await page.getByLabel('What are you stuck on?').fill('How do I read a stack trace properly?');
  await page.getByRole('button', { name: 'Post doubt' }).click();
  await page.getByRole('button', { name: 'Delete doubt' }).click();
  await sure(page, 'Delete doubt');
  await expect(page).toHaveURL(/\/huddle\/doubts$/);
  // The deleted doubt is gone from the open list.
  await expect(page.getByText('No open doubts right now.')).toBeVisible();
  await expect(page.getByRole('link', { name: new RegExp(`Short question ${t}`) })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Resolved' }).click();
  await expect(page.getByText('No resolved doubts right now.')).toBeVisible();
  await page.getByRole('tab', { name: 'Mine' }).click();
  await expect(page.getByText('You have not asked anything yet.')).toBeVisible();
});
