import { expect, test } from '@playwright/test';
import { STUDENT_SESSION, expectNoSidewaysScroll } from './helpers';

test.use({ storageState: STUDENT_SESSION });

test('an exercise is a practice space: no fake submit, a sandboxed preview that shows console output', async ({
  page,
}) => {
  await page.goto('/skills/js-modern/exercise');
  await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 30_000 });

  // On a phone the editor must keep room for several lines, not collapse.
  const editorBox = await page.locator('.monaco-editor').first().boundingBox();
  expect(editorBox?.height ?? 0).toBeGreaterThan(200);

  await expect(page.getByRole('button', { name: /submit/i })).toHaveCount(0);
  await expect(page.getByText(/\+120 XP/)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Take the skill test' })).toHaveAttribute(
    'href',
    '/prove/test/js-modern',
  );
  await expect(page.getByRole('link', { name: 'Solve a graded challenge' })).toBeVisible();

  // Nothing runs on its own: the preview waits for Run.
  await expect(page.getByText('Press Run to see your code.')).toBeVisible();

  // Typing before the starter code has loaded would be overwritten by it.
  await expect(page.locator('.view-lines').first()).toContainText(/\w/);
  await page.locator('.monaco-editor').first().click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type("console.log('hello from the preview')", { delay: 40 });
  await page.getByRole('button', { name: 'Run' }).click();
  await expect(page.getByRole('log', { name: 'Preview console' })).toContainText(
    'hello from the preview',
    { timeout: 15_000 },
  );
  await expect(page.getByTitle('Live preview of your code')).toHaveAttribute(
    'sandbox',
    'allow-scripts',
  );

  // An edit marks the preview out of date until Run is pressed again.
  await page.getByRole('textbox', { name: 'Code: index.ts' }).focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(';throw new Error("boom")', { delay: 40 });
  await expect(page.getByText('(out of date)')).toBeVisible();
  await page.getByRole('button', { name: 'Run' }).click();
  await expect(page.getByRole('log', { name: 'Preview console' })).toContainText('boom', {
    timeout: 15_000,
  });
  await expectNoSidewaysScroll(page);
});
