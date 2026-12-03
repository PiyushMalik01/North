import { expect, test } from '@playwright/test';
import { STUDENT_SESSION, expectNoSidewaysScroll, watchErrors } from './helpers';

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
  await page.locator('.monaco-editor').first().click();
  await page.keyboard.type('# typed by the test');
  await expect(page.locator('.view-lines').first()).toContainText('typed by the test');

  // Switching language shows that language's own starter, not what was typed.
  const other = languages.getByRole('tab').last();
  await other.click();
  await expect(other).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.view-lines').first()).not.toContainText('typed by the test');
  await expectNoSidewaysScroll(page);
  // Monaco rejects its own pending loads with exactly this message when the model changes.
  expect(errors.filter((m) => m !== 'Canceled')).toEqual([]);
});
