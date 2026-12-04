import { expect, test, type Page } from '@playwright/test';
import {
  STUDENT_SESSION,
  expectNoSidewaysScroll,
  forgetStudentPaperAttempts,
  watchErrors,
} from './helpers';

/** The seeded North practice paper of the DSA subject: 12 choice questions of 1 mark, then 4 written of 7. */
const PAPER = { slug: 'dsa-practice-1', title: 'North practice paper: Data Structures and Algorithms' };
const NOTE = 'Merge sort splits the array, sorts each half and merges them in linear time.';

test.use({ storageState: STUDENT_SESSION });

test.beforeEach(forgetStudentPaperAttempts);
test.afterAll(forgetStudentPaperAttempts);

async function startAttempt(page: Page): Promise<void> {
  await page.goto(`/chart/pyqs/${PAPER.slug}`);
  await page.getByRole('button', { name: 'Start timed attempt' }).click();
  await expect(page).toHaveURL(/\/chart\/pyqs\/attempt\//);
  await expect(page.getByRole('timer', { name: 'Time left' })).toBeVisible();
}

test('a practice paper is labelled as North practice and shows its solutions on request', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/chart/pyqs?tree=dsa');
  await expect(page.getByText('North practice paper', { exact: true })).toBeVisible();
  await expect(page.getByText(/College exam/)).toHaveCount(0);
  await page.getByRole('link', { name: `Open: ${PAPER.title}` }).click();

  await expect(page).toHaveURL(new RegExp(`/chart/pyqs/${PAPER.slug}$`));
  await expect(page.getByRole('heading', { name: PAPER.title })).toBeVisible();
  await expect(page.getByText('North practice paper', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/^Answer: /)).toHaveCount(0);
  await page.getByRole('button', { name: 'Show solutions' }).click();
  await expect(page.getByText('Solutions are shown.')).toBeVisible();
  await expect(page.getByText('Answer: B. 1116')).toBeVisible();
  await expect(page.getByText('Marking points').first()).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('an attempt keeps its answers over a reload, is handed in, marked and reviewed', async ({ page }) => {
  const errors = watchErrors(page);
  await startAttempt(page);

  const radios = page.getByRole('radio');
  const essay = page.getByRole('list', { name: 'Questions' }).getByRole('textbox').first();
  // Question 1 is keyed B and question 2 is keyed D: two right answers.
  await radios.nth(1).check();
  await radios.nth(7).check();
  const saved = page.waitForResponse(
    (r) => r.request().method() === 'POST' && (r.request().postData() ?? '').includes(NOTE)
  );
  await essay.fill(NOTE);
  await essay.blur();
  await saved;
  await expectNoSidewaysScroll(page);

  await page.reload();
  await expect(page.getByRole('radio').nth(1)).toBeChecked();
  await expect(page.getByRole('radio').nth(7)).toBeChecked();
  await expect(page.getByRole('list', { name: 'Questions' }).getByRole('textbox').first()).toHaveValue(NOTE);

  await page.getByRole('button', { name: 'Hand in', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Confirm hand in' })).toContainText('unanswered');
  await page.getByRole('button', { name: 'Hand in now' }).click();

  // The four written questions are 13 to 16, 7 marks each.
  await expect(page.getByRole('heading', { name: 'Mark your written answers' })).toBeVisible();
  await expect(page.getByText(NOTE)).toBeVisible();
  for (const n of [13, 14, 15, 16]) {
    await page.getByRole('spinbutton', { name: `Your marks for question ${n}, out of 7` }).fill('3');
  }
  await page.getByRole('button', { name: 'Save my marks' }).click();

  await expect(page.getByText('2 of 12', { exact: true })).toBeVisible();
  await expect(page.getByText('Written answers, marked by you: 12 of 28')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark my written answers' })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('while an attempt is running the paper page refuses solutions and offers the way back', async ({ page }) => {
  await startAttempt(page);
  await expectNoSidewaysScroll(page);

  await page.goto(`/chart/pyqs/${PAPER.slug}`);
  await page.getByRole('button', { name: 'Show solutions' }).click();
  await expect(page.getByText('Solutions open after the running attempt is handed in.')).toBeVisible();
  await expect(page.getByText(/^Answer: /)).toHaveCount(0);

  await page.getByRole('button', { name: 'Resume the attempt' }).click();
  await expect(page).toHaveURL(/\/chart\/pyqs\/attempt\//);
  await expect(page.getByRole('timer', { name: 'Time left' })).toBeVisible();
});
