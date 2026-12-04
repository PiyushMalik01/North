import { expect, test, type Page } from '@playwright/test';
import {
  STUDENT_SESSION,
  createLearners,
  expectNoSidewaysScroll,
  forgetLearners,
  forgetPractice,
  insertStudentSubmission,
  openJavaScript,
  passStudentSubmissions,
  signIn,
  watchErrors,
  type Learner,
} from './helpers';

const card = (page: Page) => page.getByRole('group', { name: 'Current card', exact: true });
const verdict = (page: Page) => page.getByRole('status').filter({ hasText: /^(Right|Not quite)/ });

let learners: Learner[] = [];
test.afterEach(async () => {
  if (learners.length) {
    await forgetLearners(learners);
    await forgetPractice(learners);
  }
  learners = [];
});

/** A fresh learner with JavaScript open, signed in, and a card of `tile` open on the arcade. */
async function openCard(page: Page, tile: RegExp): Promise<void> {
  learners = await createLearners(Math.random().toString(36).slice(2, 8), ['Wave']);
  await openJavaScript(learners[0]);
  await signIn(page, learners[0].email);
  await page.goto('/spark/arcade');
  await page.getByRole('button', { name: tile }).click();
  await expect(card(page)).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Opening' })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
}

test('a duet card takes a version and a reason, then reveals the answer', async ({ page }) => {
  const errors = watchErrors(page);
  await openCard(page, /^Duet/);

  await expect(card(page).getByText('Version A', { exact: true }).first()).toBeVisible();
  await card(page).getByRole('group', { name: 'Which version would you merge?' }).getByRole('radio').first().check();
  await card(page).getByRole('group', { name: 'Why?' }).getByRole('radio').first().check();
  await card(page).getByRole('button', { name: 'Send answer' }).click();

  await expect(verdict(page)).toBeVisible();
  await expect(card(page).getByText('Right answer').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Another one' })).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('a stitch nor card takes a reply and reveals the answer, with no typed answer while AI is off', async ({ page }) => {
  const errors = watchErrors(page);
  await openCard(page, /^Stitch Nor/);

  // Typed answers need AI, which CI does not connect: the card hides the switch then.
  await expect(card(page).getByRole('switch', { name: 'Write your own' })).toHaveCount(0);
  await card(page).getByRole('group', { name: 'Pick the best reply' }).getByRole('radio').first().check();
  await card(page).getByRole('button', { name: 'Send answer' }).click();

  await expect(verdict(page)).toBeVisible();
  await expect(card(page).getByText('Right answer').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Another one' })).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test.describe('the roast of a passing submission', () => {
  test.use({ storageState: STUDENT_SESSION });

  test('is offered in the history of a challenge and shows roast lines or the clean message', async ({ page }) => {
    const errors = watchErrors(page);
    const remove = await insertStudentSubmission(
      'sum-array',
      'javascript',
      'var total = 0;\nfunction sum(a) {\n  for (var i = 0; i < a.length; i++) { total = total + a[i]; }\n  console.log(total);\n  return total;\n}\n'
    );
    try {
      await passStudentSubmissions('sum-array');
      await page.goto('/prove/code/sum-array');
      await page.getByText('History', { exact: true }).click();

      const roastButton = page.getByRole('button', { name: 'Roast my code' }).first();
      await expect(roastButton).toBeVisible();
      await roastButton.click();
      const roast = page.getByRole('region', { name: 'Roast' });
      await expect(roast).toBeVisible();
      await expect(roast.getByText('Reading your code...')).toBeHidden();
      await expect(roast.getByRole('alert')).toHaveCount(0);
      await expect(roast.getByText(/^Line \d+$/).first().or(roast.getByText(/Nothing to roast/))).toBeVisible();
      await expectNoSidewaysScroll(page);

      await roast.getByRole('button', { name: 'Close roast' }).click();
      await expect(roast).toHaveCount(0);
      expect(errors.filter((m) => m !== 'Canceled')).toEqual([]);
    } finally {
      await remove();
    }
  });
});
