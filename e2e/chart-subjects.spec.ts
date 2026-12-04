import { expect, test, type Page } from '@playwright/test';
import { STUDENT_SESSION, expectNoSidewaysScroll, forgetStudentSubjects, watchErrors } from './helpers';

/** A seeded subject tree (prisma/seeds/data/subjects/dsa) and its seeded North practice paper. */
const SUBJECT = { slug: 'dsa', name: 'Data Structures and Algorithms' };

test.use({ storageState: STUDENT_SESSION });

test.beforeEach(forgetStudentSubjects);
test.afterAll(forgetStudentSubjects);

const saved = (page: Page) =>
  page.waitForResponse((r) => r.url().endsWith('/api/subjects') && r.request().method() === 'PUT');
const follow = (page: Page) => page.getByRole('button', { name: `Follow ${SUBJECT.name}`, exact: true });
const unfollow = (page: Page) => page.getByRole('button', { name: `Unfollow ${SUBJECT.name}`, exact: true });

async function followSubject(page: Page): Promise<void> {
  await page.goto('/chart');
  await expect(page.getByText('You are not following any subject yet')).toBeVisible();
  const done = saved(page);
  await follow(page).click();
  await done;
  await expect(unfollow(page)).toBeVisible();
}

test('following a subject moves it to your subjects and it stays after a reload', async ({ page }) => {
  const errors = watchErrors(page);
  await followSubject(page);

  await expect(follow(page)).toHaveCount(0);
  await expect(page.getByText('You are not following any subject yet')).toHaveCount(0);
  await expect(page.getByText('Topics cleared')).toBeVisible();
  await expectNoSidewaysScroll(page);

  await page.reload();
  await expect(unfollow(page)).toBeVisible();
  await expect(follow(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('unfollowing a subject puts it back in the list of all subjects', async ({ page }) => {
  await followSubject(page);

  const done = saved(page);
  await unfollow(page).click();
  await done;
  await expect(follow(page)).toBeVisible();
  await expect(unfollow(page)).toHaveCount(0);
  await expect(page.getByText('You are not following any subject yet')).toBeVisible();

  await page.reload();
  await expect(follow(page)).toBeVisible();
});

test('a followed subject lists its topics by unit and links to its past papers', async ({ page }) => {
  await followSubject(page);

  const panel = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: `Topics of ${SUBJECT.name}` }) });
  await panel.getByRole('button', { name: `Topics of ${SUBJECT.name}` }).click();
  await expect(panel.getByRole('heading', { level: 4 }).first()).toBeVisible();
  expect(await panel.getByRole('listitem').count()).toBeGreaterThan(0);
  await expectNoSidewaysScroll(page);

  await panel.getByRole('link', { name: `Past papers for ${SUBJECT.name}` }).click();
  await expect(page).toHaveURL(new RegExp(`/chart/pyqs\\?tree=${SUBJECT.slug}$`));
  await expect(page.getByLabel('Subject')).toHaveValue(SUBJECT.slug);
  await expect(page.getByRole('link', { name: /^Open: North practice paper: Data Structures/ })).toBeVisible();
});
