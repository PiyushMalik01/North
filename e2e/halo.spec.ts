import { expect, test, type Page, type TestInfo } from '@playwright/test';
import {
  STUDENT_SESSION,
  createLearners,
  expectNoSidewaysScroll,
  forgetLearners,
  giveStreak,
  istDay,
  signIn,
  watchErrors,
  type Learner,
} from './helpers';

const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  learners = [];
});

async function learner(page: Page): Promise<Learner> {
  const [l] = (learners = await createLearners(tag(), ['Halo']));
  await signIn(page, l.email);
  return l;
}

/** One full-page screenshot per state, per project (desktop and phone). */
async function shoot(page: Page, info: TestInfo, state: string): Promise<void> {
  // The app scrolls inside its shell, so a tall window is what shows the whole page.
  await page.setViewportSize({ width: page.viewportSize()?.width ?? 1280, height: 3200 });
  await page.screenshot({ path: `test-results/halo/${state}-${info.project.name}.png`, fullPage: true });
}

/** The value printed above a stat's label. */
const valueOf = (page: Page, label: string) =>
  page.getByText(label, { exact: true }).locator('xpath=../preceding-sibling::p');

test.describe('halo with the seeded student', () => {
  test.use({ storageState: STUDENT_SESSION });

  test('loads without errors, and never shows a streak of 0 before the data arrives', async ({ page }, info) => {
    const errors = watchErrors(page);
    const delay = async (route: import('@playwright/test').Route) => {
      await new Promise((r) => setTimeout(r, 2500));
      await route.continue();
    };
    await page.route('**/api/progress', delay);
    await page.route('**/api/activity', delay);

    await page.goto('/halo');
    await expect(page.getByRole('heading', { name: 'Streak' })).toBeVisible();
    // While both reads are held back, there is a placeholder and no figure.
    await expect(valueOf(page, 'Current streak')).toHaveText(/^-\s*loading$/);
    await expect(page.getByText('0 day streak')).toHaveCount(0);
    await expect(page.getByText('Your streak starts the first day')).toHaveCount(0);
    if ((page.viewportSize()?.width ?? 0) >= 640) {
      await expect(page.getByRole('link', { name: 'Streak loading' })).toBeVisible();
    }
    await shoot(page, info, 'loading');

    const real = (await (await page.request.get('/api/progress')).json()) as { streakDays: number };
    await expect(page.getByText('Streak loading')).toHaveCount(0);
    await expect(
      page.locator('dl dt', { hasText: 'day streak' }).locator('xpath=preceding-sibling::dd')
    ).toHaveText(String(real.streakDays));
    await expect(page.getByRole('heading', { name: 'Attributes' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Aura and titles' })).toBeVisible();
    await expect(page.getByText('First proof')).toBeVisible();
    await expectNoSidewaysScroll(page);
    await shoot(page, info, 'seeded');
    expect(errors).toEqual([]);
  });
});

test('a streak with a frozen day shows the freeze, the count and the longest streak', async ({ page }, info) => {
  const l = await learner(page);
  const frozen = istDay(1);
  await giveStreak(l, { streak: 9, longest: 12, freezes: 1, frozenDay: frozen });
  await page.goto('/halo');

  await expect(valueOf(page, 'Current streak')).toHaveText(/^9\s*days$/);
  await expect(valueOf(page, 'Longest streak')).toHaveText(/^12\s*days$/);
  await expect(valueOf(page, 'Freezes held')).toHaveText('1 of 2');
  await expect(page.getByText('A freeze covers one missed day. You earn one for every 7 days of streak, and can hold 2.')).toBeVisible();
  await expect(page.getByText('A freeze covered yesterday, so your streak kept going.')).toBeVisible();
  await expect(page.getByRole('img', { name: new RegExp(`covered by a streak freeze \\(${frozen}\\)`) })).toBeVisible();
  await expect(page.locator(`[title="${frozen}: covered by a streak freeze"]`)).toHaveCount(1);
  await expect(page.getByText('Covered by a freeze')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await shoot(page, info, 'frozen');
});

test('a longest streak equal to the current one says so, with no freezes held', async ({ page }, info) => {
  const l = await learner(page);
  await giveStreak(l, { streak: 5, longest: 5, freezes: 0 });
  await page.goto('/halo');
  await expect(valueOf(page, 'Longest streak')).toHaveText(/^5\s*days$/);
  await expect(valueOf(page, 'Freezes held')).toHaveText('0 of 2');
  await expect(page.getByText('This is your longest streak so far, and it is still going.')).toBeVisible();
  await shoot(page, info, 'equal-longest');
});

test('a new learner sees a plain first-day message, a neutral attribute state and the title rules', async ({ page }, info) => {
  await learner(page);
  await page.goto('/halo');

  await expect(page.getByText('Your streak starts the first day you finish a lesson, an assessment or a quest.')).toBeVisible();
  await expect(page.getByText('Current streak', { exact: true })).toHaveCount(0);
  await expect(page.getByText('starts from your onboarding answers and then moves only on evidence you earn')).toBeVisible();
  for (const name of ['Depth', 'Execution', 'Consistency', 'Collaboration', 'Clarity']) {
    await expect(page.getByRole('progressbar', { name })).toBeVisible();
  }
  await expect(page.getByText('Aura starts when you prove your first skill.')).toBeVisible();
  await expect(page.getByText('To earn it: Prove any one skill.')).toBeVisible();
  await expect(page.getByText('You lost')).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shoot(page, info, 'new-learner');
});

test('a failed activity read and a failed play read leave the rest of halo working', async ({ page }, info) => {
  await page.route('**/api/activity', (route) => route.abort());
  await page.route('**/api/play/today', (route) => route.fulfill({ status: 503, body: '{}' }));
  await learner(page);
  await page.goto('/halo');

  await expect(page.getByText('Could not load your activity.')).toBeVisible();
  await expect(page.getByText('Could not load your Aura and titles.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Attributes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Streak' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Gleams' })).toBeVisible();
  await expect(page.getByText('0 day streak')).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shoot(page, info, 'failed-reads');
});
