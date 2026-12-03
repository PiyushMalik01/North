import { expect, test } from '@playwright/test';
import { ADMIN_SESSION, STUDENT_SESSION, expectNoSidewaysScroll, watchErrors } from './helpers';

test.describe('as a student', () => {
  test.use({ storageState: STUDENT_SESSION });

  test('a student cannot open the admin area', async ({ page }) => {
    await page.goto('/admin/content');
    await expect(page).toHaveURL(/\/dashboard/);

    const response = await page.request.get('/api/admin/skills');
    expect(response.status()).toBe(403);
  });
});

test.describe('as an admin', () => {
  test.use({ storageState: ADMIN_SESSION });

  test('an admin sees the tree and cannot pick a prerequisite that would loop', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto('/admin/content');
    await page.getByRole('tab', { name: 'Skill tree' }).click();

    await expect(page.getByText(/25 skills in 6 branches/)).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Published' })).toBeChecked();
    await expectNoSidewaysScroll(page);

    // Every other skill depends on the root, directly or not, so none of them
    // may become its prerequisite. Nothing is saved: the dialog is closed.
    await page.getByRole('button', { name: 'Edit How the Web Actually Works' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Edit skill' })).toBeVisible();
    await expect(dialog.getByLabel('Slug')).toBeDisabled();
    const choices = dialog.getByRole('group', { name: 'Prerequisites' }).getByRole('checkbox');
    expect(await choices.count()).toBeGreaterThan(1);
    for (const choice of await choices.all()) await expect(choice).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Lessons are listed for the skill that was asked for.
    await page.getByRole('button', { name: 'Lessons of How the Web Actually Works' }).click();
    await expect(
      page.getByRole('dialog').getByText('High-performance browser networking')
    ).toBeVisible();

    expect(errors).toEqual([]);
  });
});
