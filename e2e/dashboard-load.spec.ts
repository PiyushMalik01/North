import { expect, test } from '@playwright/test';
import { STUDENT_SESSION } from './helpers';

test.describe('dashboard when progress does not load', () => {
  test.use({ storageState: STUDENT_SESSION });

  test('a failed load says so and offers a retry, instead of showing zeros', async ({ page }) => {
    let fail = true;
    const maybeFail = (route: import('@playwright/test').Route) =>
      fail ? route.fulfill({ status: 500, body: '{}' }) : route.continue();
    await page.route('**/api/progress', maybeFail);
    await page.route('**/api/activity', maybeFail);

    await page.goto('/dashboard');
    await expect(page.getByText('Could not load your progress.')).toBeVisible();
    await expect(page.getByText('Could not load your activity.')).toBeVisible();
    // The first-run screen is for learners with nothing, not for a failed load.
    await expect(page.getByText('Your progress is not available right now.')).toBeVisible();

    fail = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByText('Could not load your progress.')).toBeHidden();
    await expect(page.getByText('Your progress is not available right now.')).toBeHidden();
  });
});
