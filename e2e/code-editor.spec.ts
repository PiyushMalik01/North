import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  STUDENT_SESSION,
  expectNoSidewaysScroll,
  insertStudentSubmission,
  watchErrors,
} from './helpers';

test.use({ storageState: STUDENT_SESSION });

test('the old /codespaces address lands on the coding challenges', async ({ page }) => {
  await page.goto('/codespaces');
  await expect(page).toHaveURL(/\/prove\/code$/);
  await expect(page.getByRole('heading', { name: 'Coding challenges' })).toBeVisible();
});

test('a challenge shows the editor and the language picker, and typing changes the code', async ({
  page,
}) => {
  const errors = watchErrors(page);

  await page.goto('/prove/code/sum-array');
  await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 30_000 });
  const languages = page.getByRole('tablist', { name: 'Language' });
  await expect(languages).toBeVisible();

  // Typing before the starter code has loaded would be overwritten by it.
  await expect(page.locator('.view-lines').first()).toContainText(/\w/);
  // Monaco can still swap the model once after it first paints and drop what was typed,
  // so retry the whole click-and-type step instead of trusting one attempt.
  await expect(async () => {
    await page.locator('.monaco-editor').first().click();
    await page.keyboard.type('# typed by the test');
    await expect(page.locator('.view-lines').first()).toContainText('typed by the test', {
      timeout: 2_000,
    });
  }).toPass({ timeout: 15_000 });

  // Switching language shows that language's own starter, not what was typed.
  const other = languages.getByRole('tab').last();
  await other.click();
  await expect(other).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.view-lines').first()).not.toContainText('typed by the test');
  await expectNoSidewaysScroll(page);
  // Monaco rejects its own pending loads with exactly this message when the model changes.
  expect(errors.filter((m) => m !== 'Canceled')).toEqual([]);
});

test('history lists an earlier submission, loads it into the editor and downloads it', async ({
  page,
}) => {
  const source = 'print("e2e history marker")';
  const remove = await insertStudentSubmission('sum-array', 'python', source);
  try {
    await page.goto('/prove/code/sum-array');
    await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 30_000 });

    await page.getByText('History', { exact: true }).click();
    // Newest first, so the row inserted above is the first one even if a killed run left others.
    const row = page.getByRole('listitem').filter({ hasText: /tests|Passed/ }).first();
    await expect(row).toContainText('1 of 3 tests');
    await expect(row).toContainText('Python');
    await row.getByRole('button', { name: 'Load' }).click();

    await expect(page.getByRole('tab', { name: 'Python' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.view-lines').first()).toContainText('e2e history marker', {
      timeout: 15_000,
    });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('sum-array.py');
    expect(readFileSync(await download.path(), 'utf8')).toBe(source);
  } finally {
    await remove();
  }
});
