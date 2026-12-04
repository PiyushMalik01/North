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

/** The college request endpoint answered with `status`. */
const refused = (page: Page, status: number) =>
  page.waitForResponse((r) => r.url().endsWith('/api/colleges') && r.request().method() === 'POST' && r.status() === status);

const sure = (page: Page, name: string) => page.getByRole('dialog').getByRole('button', { name, exact: true }).click();

test('a learner with no college requests one and waits for North', async ({ page }) => {
  const errors = watchErrors(page);
  const t = tag();
  tags.push(t);
  learners = await createLearners(t, ['Ravi']);
  await signIn(page, learners[0].email);
  await page.goto('/huddle/college');
  await expect(page.getByText(/verifies you at once/)).toBeVisible();

  const name = `E2E ${t} Institute of a Very Long Name That Must Wrap Properly On A Phone`;
  await page.getByLabel('College name').fill(name);
  await page.getByLabel('City (optional)').fill('Testville');
  // Domain rules are the server's, shown in its words.
  await page.getByLabel(/Email domains/).fill('gmail.com');
  await Promise.all([refused(page, 400), page.getByRole('button', { name: 'Request this college' }).click()]);
  await expect(page.getByRole('alert').filter({ hasText: 'public domain' })).toBeVisible();
  await page.getByLabel(/Email domains/).fill(`e2e${t}.test.example.org`);
  await page.getByRole('button', { name: 'Request this college' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'waits for a North admin' })).toBeVisible();

  // A second request is refused in the server's words, not a crash.
  await page.getByLabel('College name').fill(`E2E ${t} Second`);
  await page.getByLabel(/Email domains/).fill(`two${t}.test.example.org`);
  await Promise.all([refused(page, 409), page.getByRole('button', { name: 'Request this college' }).click()]);
  await expect(page.getByRole('alert').filter({ hasText: 'already have a college request' })).toBeVisible();

  await expectNoSidewaysScroll(page);
  // Exactly the two refusals asserted above, nothing else.
  expect(errors).toHaveLength(2);
  expect(errors.every((e) => /Failed to load resource.*status of 4(00|09)/.test(e))).toBe(true);
});

test('joining waits for a college admin, who approves it', async ({ page, browser }) => {
  const t = tag();
  tags.push(t);
  learners = await createLearners(t, ['Asha', 'Bela']);
  const [admin, student] = learners;
  const college = await seedCollege(t);
  await seedMember(admin, college, 'COLLEGE_ADMIN');

  await signIn(page, student.email);
  await page.goto('/huddle/college');
  await page.getByLabel('Find a college').fill(college.name);
  await page.getByRole('button', { name: `Join ${college.name}` }).click();
  await expect(page.getByText('A college admin has to approve you.')).toBeVisible();
  await expect(page.getByText('Waiting for approval')).toBeVisible();
  await expectNoSidewaysScroll(page);

  const adminPage = await learnerPage(browser, page, admin.email);
  await adminPage.goto('/huddle/college');
  await expect(adminPage.getByRole('list', { name: 'Pending members' }).getByText(student.name)).toBeVisible();
  await expectNoSidewaysScroll(adminPage);
  await adminPage.getByRole('button', { name: `Approve ${student.name}` }).click();
  await expect(adminPage.getByText('Nobody is waiting for approval.')).toBeVisible();
  await adminPage.getByRole('tab', { name: 'Active' }).click();
  await expect(adminPage.getByRole('list', { name: 'Active members' }).getByText(student.name)).toBeVisible();
  await adminPage.context().close();

  await page.reload();
  await expect(page.getByRole('heading', { name: college.name })).toBeVisible();
  await expect(page.getByText('Student', { exact: true })).toBeVisible();
  await expect(page.getByText(/approval by a college admin/)).toBeVisible();

  // Leaving asks first.
  await page.getByRole('button', { name: 'Leave college' }).click();
  await sure(page, 'Leave college');
  await expect(page.getByLabel('Find a college')).toBeVisible();
});

test('a member applies to teach and the college admin approves', async ({ page, browser }) => {
  const t = tag();
  tags.push(t);
  learners = await createLearners(t, ['Chitra', 'Dev']);
  const [admin, student] = learners;
  const college = await seedCollege(t);
  await seedMember(admin, college, 'COLLEGE_ADMIN');
  await seedMember(student, college, 'STUDENT');

  await signIn(page, student.email);
  await page.goto('/huddle/college');
  await expect(page.getByRole('heading', { name: 'Mentor board' })).toBeVisible();
  await page.getByLabel('Tell us what you can teach').fill('Data structures, four years of tutoring.');
  await page.getByRole('button', { name: 'Apply to teach' }).click();
  await expect(page.getByText('Your application is waiting for a decision.')).toBeVisible();
  await expectNoSidewaysScroll(page);

  const adminPage = await learnerPage(browser, page, admin.email);
  await adminPage.goto('/huddle/college');
  const apps = adminPage.getByRole('list', { name: 'Teacher applications' });
  await expect(apps.getByText('Data structures, four years of tutoring.')).toBeVisible();
  await adminPage.getByRole('button', { name: `Approve ${student.name} as teacher` }).click();
  await expect(adminPage.getByText('No applications are waiting.')).toBeVisible();
  await adminPage.context().close();

  await page.reload();
  await expect(page.getByText('Teacher', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Apply to teach' })).toHaveCount(0);
});

test('a learner with no college can apply to teach North-wide', async ({ page }) => {
  const errors = watchErrors(page);
  const t = tag();
  learners = await createLearners(t, ['Esha']);
  await signIn(page, learners[0].email);
  await page.goto('/huddle/college');
  await page.getByLabel('Tell us what you can teach').fill('Calculus for first years.');
  await page.getByRole('button', { name: 'Apply to teach' }).click();
  await expect(page.getByText('Your application is waiting for a decision.')).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
