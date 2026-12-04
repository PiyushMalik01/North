import { expect, test } from '@playwright/test';
import { STUDENT_SESSION, expectNoSidewaysScroll, forgetStudentSittings, watchErrors } from './helpers';

test.use({ storageState: STUDENT_SESSION });

test.beforeEach(forgetStudentSittings);
test.afterAll(forgetStudentSittings);

test('the mock page shows the exam-eve sprint card for a subject', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/chart/mock?tree=dsa');

  await expect(page.getByRole('heading', { name: 'Exam-eve sprint' })).toBeVisible();
  await expect(page.getByText('Kal exam hai')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Start the sprint/ })).toBeEnabled();
  // No mock exam is seeded for a subject: the list shows the mocks the question bank allows, or says there are none.
  await expect(page.getByRole('heading', { name: 'Mock exams', level: 2 })).toBeVisible();
  await expect(
    page.getByText('No mock exams for this subject yet').or(page.getByText(/^(Whole subject|One skill)$/).first())
  ).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('a sprint keeps its answers over a reload, is handed in and leads to the sheet of misses', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/chart/mock?tree=dsa');
  await page.getByRole('button', { name: /^Start the sprint/ }).click();
  await expect(page).toHaveURL(/\/chart\/mock\/attempt\//);

  const groups = page.getByRole('group').filter({ has: page.getByRole('radio') });
  await expect(groups.first()).toBeVisible();
  await expectNoSidewaysScroll(page);

  // The first choice of the first question is saved to the server, and still chosen after a reload.
  await groups.first().locator('label').first().click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await page.reload();
  await expect(groups.first()).toBeVisible();
  await expect(groups.first().getByRole('radio').first()).toBeChecked();

  // Any answer will do: the sheet is robust to a clean sprint as well as to misses.
  for (const group of await groups.all()) await group.locator('label').first().click();
  await page.getByRole('button', { name: 'Submit section' }).click();

  const sheet = page.getByRole('link', { name: 'See what you missed' });
  await expect(sheet).toBeVisible();
  await expect(page.getByText('A sprint pays no XP: it shows what to read tonight.')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await sheet.click();

  await expect(page).toHaveURL(/\/chart\/mock\/sprint\//);
  await expect(page.getByRole('heading', { name: 'What you missed' })).toBeVisible();
  await expect(page.getByText(/^You scored \d+ of \d+$/)).toBeVisible();
  await expect(page.getByText('A clean sprint').or(page.getByText(/: \d+ missed$/).first())).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
