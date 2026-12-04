import { expect, test, type Page } from '@playwright/test';
import {
  createLearners, expectNoSidewaysScroll, forgetCollege, forgetEvents, forgetLearners, learnerPage, registerFor,
  seedCollege, seedEvent, seedMember, signIn, watchErrors, type College, type Learner,
} from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);
test.describe.configure({ timeout: 120_000 });

let learners: Learner[] = [];
let college: College | null = null;
let events: string[] = [];
test.afterEach(async () => {
  await forgetEvents(events);
  if (college) await forgetCollege(college);
  await forgetLearners(learners);
  learners = [];
  college = null;
  events = [];
});

const card = (page: Page, title: string) => page.locator('article', { hasText: title });

/** Events start in the list ordered by time; the seeded ones start within the hour. */
async function open(page: Page, email: string): Promise<void> {
  await signIn(page, email);
  await page.goto('/flare');
  await expect(page.getByRole('heading', { name: 'Events you can still join' })).toBeVisible();
}

test('register, reload, then cancel after the confirm', async ({ page }) => {
  const errors = watchErrors(page);
  const t = tag();
  [learners[0]] = await createLearners(t, ['Reg']);
  events.push(t);
  const title = await seedEvent(t, { capacity: 5 });
  await open(page, learners[0].email);

  const ev = card(page, title);
  await expect(ev.getByText('5 of 5 places left')).toBeVisible();
  await ev.getByRole('button', { name: 'Register' }).click();
  await expect(ev.getByRole('button', { name: /You are in/ })).toBeVisible();
  await expect(ev.getByText('4 of 5 places left')).toBeVisible();

  await page.reload();
  await expect(card(page, title).getByRole('button', { name: /You are in/ })).toBeVisible();

  await card(page, title).getByRole('button', { name: /You are in/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel registration' }).click();
  await expect(card(page, title).getByRole('button', { name: 'Register', exact: true })).toBeVisible();
  await expect(card(page, title).getByText('5 of 5 places left')).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors.filter((e) => !/40[49]|Failed to load resource/.test(e))).toEqual([]);
});

test('an event that fills up under you shows the server message and no places left', async ({ page }) => {
  const t = tag();
  learners = await createLearners(t, ['Late', 'Early']);
  events.push(t);
  const title = await seedEvent(t, { capacity: 1 });
  await open(page, learners[0].email);
  await expect(card(page, title).getByText('1 of 1 places left')).toBeVisible();

  await registerFor(t, learners[1]);
  await card(page, title).getByRole('button', { name: 'Register' }).click();
  await expect(card(page, title).getByRole('alert')).toHaveText('This event is full');
  await expect(card(page, title).getByRole('button', { name: 'No places left' })).toBeDisabled();
});

test('a college-only event is shown to its members and hidden from an outsider', async ({ page, browser }) => {
  const t = tag();
  learners = await createLearners(t, ['Inside', 'Outside']);
  college = await seedCollege(t);
  await seedMember(learners[0], college);
  events.push(t);
  const title = await seedEvent(t, { college });

  await open(page, learners[0].email);
  await expect(card(page, title)).toBeVisible();
  await expect(card(page, title).getByText(college.name)).toBeVisible();

  const outsider = await learnerPage(browser, page, learners[1].email);
  await outsider.goto('/flare');
  await expect(outsider.getByRole('heading', { name: 'Events you can still join' })).toBeVisible();
  // The list has answered: no loading rows are left.
  await expect(outsider.locator('.animate-pulse')).toHaveCount(0);
  await expect(card(outsider, title)).toHaveCount(0);
  await outsider.context().close();
});

test('a college admin hosts a college event; a student is not offered the button', async ({ page, browser }) => {
  const t = tag();
  learners = await createLearners(t, ['Boss', 'Pupil']);
  college = await seedCollege(t);
  await seedMember(learners[0], college, 'COLLEGE_ADMIN');
  await seedMember(learners[1], college);
  const title = `E2E Hosted ${t}`;

  await open(page, learners[0].email);
  await page.getByRole('button', { name: 'Host an event' }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Run by').fill('The E2E club');
  await page.getByLabel('What it is').fill('A workshop made by a browser test.');
  const start = new Date(Date.now() + 3 * 24 * 3600 * 1000);
  const local = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}T10:00`;
  await page.getByLabel('Starts').fill(local);
  await page.getByLabel('Who can see and join it').selectOption('COLLEGE');
  await page.getByRole('button', { name: 'Create event' }).click();
  await expect(page.getByRole('button', { name: 'Create event' })).toBeHidden();
  await expect(card(page, title)).toBeVisible();
  await expect(card(page, title).getByText(college.name)).toBeVisible();
  await expectNoSidewaysScroll(page);

  const student = await learnerPage(browser, page, learners[1].email);
  await student.goto('/flare');
  await expect(card(student, title)).toBeVisible();
  await expect(student.getByRole('button', { name: 'Host an event' })).toHaveCount(0);
  await student.context().close();
});
