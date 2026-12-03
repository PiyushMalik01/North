import { expect, test } from '@playwright/test';
import {
  STUDENT_SESSION,
  expectNoSidewaysScroll,
  forgetStudentAttempts,
  watchErrors,
} from './helpers';

/** The open root skill of the seeded tree. */
const SKILL = { slug: 'web-platform', name: 'How the Web Actually Works' };

test.use({ storageState: STUDENT_SESSION });

test.beforeEach(forgetStudentAttempts);
test.afterAll(forgetStudentAttempts);

test('a student sits a skill test and is told their explanation is with a reviewer', async ({
  page,
}) => {
  const errors = watchErrors(page);

  await page.goto('/prove');
  const row = page.getByRole('article').filter({ hasText: SKILL.name });
  await expect(row.getByText('Not attempted')).toBeVisible();
  await row.getByRole('link', { name: /Start test/ }).click();

  // The intro says what the test is before anything starts.
  await expect(page.getByText('You pass with 70% or more overall')).toBeVisible();
  await expect(page.getByText(/counts for half of your score/)).toBeVisible();
  await expect(page.getByText('4 questions, 60 seconds')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Start test' }).click();

  // Quiz: pick the first option of every question.
  const groups = page.getByRole('group');
  await expect(groups.first()).toBeVisible();
  for (const group of await groups.all()) await group.locator('label').first().click();
  await page.getByRole('button', { name: 'Submit section' }).click();

  // Rapid fire does not open, and so does not start its clock, until asked.
  await expect(page.getByText(/The clock starts the moment you press the button/)).toBeVisible();
  await page.getByRole('button', { name: 'Start the clock' }).click();
  await expect(page.getByText(/^[01]:\d\d$/)).toBeVisible();
  // A refresh keeps the same running clock rather than a new one.
  await page.reload();
  await expect(page.getByText(/^0:\d\d$/)).toBeVisible();
  for (const group of await groups.all()) await group.locator('label').first().click();
  await page.getByRole('button', { name: 'Submit section' }).click();

  // Written explanation: too short to send, paste refused, then a real answer.
  const answer = page.locator('textarea');
  const send = page.getByRole('button', { name: 'Submit explanation' });
  await expect(answer).toBeVisible();
  await expect(send).toBeDisabled();
  await answer.evaluate((el) => {
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => 'pasted words' } });
    el.dispatchEvent(event);
  });
  await expect(page.getByText(/in your own words/).last()).toBeVisible();
  await expect(answer).toHaveValue('');

  await answer.fill('A page is a conversation. '.repeat(10).trim());
  await expect(page.getByText('259 / 4000 characters')).toBeVisible();
  await page.reload();
  await expect(answer).toHaveValue(/^A page is a conversation\./);
  await send.click();

  // With an AI key the written answer may be graded at once; without one it waits for a reviewer.
  const waiting = page.getByText('Your explanation is with a reviewer').first();
  const graded = page.getByText(/^(Passed|Not passed this time)$/i).first();
  await expect(waiting.or(graded)).toBeVisible();
  const isWaiting = await waiting.isVisible();
  if (isWaiting) {
    // Nothing about a score is shown before it is graded.
    await expect(page.getByText(/^\d+%$/)).toHaveCount(0);
  }
  await expectNoSidewaysScroll(page);

  // The list now says the same thing.
  await page.goto('/prove');
  const listed = page.getByRole('article').filter({ hasText: SKILL.name });
  if (isWaiting) {
    await expect(listed.getByText('Waiting for review')).toBeVisible();
  } else {
    await expect(listed.getByText(/Passed with|Best score/)).toBeVisible();
    await expect(listed.getByRole('link', { name: /Last result/ })).toBeVisible();
  }

  expect(errors).toEqual([]);
});
