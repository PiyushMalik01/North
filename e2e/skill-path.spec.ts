import { expect, test, type Page } from '@playwright/test';
import { STUDENT_SESSION, expectNoSidewaysScroll, watchErrors } from './helpers';

/** The root of the seeded tree, and one of the skills it gates. */
const ROOT = { slug: 'web-platform', name: 'How the Web Actually Works' };
const NEXT_SLUG = 'js-modern';

const ticks = (page: Page) => page.getByRole('checkbox', { name: /^Done: / });

/** Put every lesson on the open skill page into the wanted state. */
async function setAllLessons(page: Page, done: boolean): Promise<void> {
  const boxes = ticks(page);
  await expect(boxes.first()).toBeVisible();
  for (let i = 0; i < (await boxes.count()); i += 1) {
    const box = boxes.nth(i);
    if ((await box.getAttribute('aria-checked')) === String(done)) continue;
    await box.click();
    await expect(box).toHaveAttribute('aria-checked', String(done));
  }
}

const mapLinkTo = (page: Page, slug: string) => page.locator(`ol a[href="/skills/${slug}"]`);

test.describe('signed out', () => {
  test('a signed-out visitor can read a skill but cannot tick its lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/skills/${ROOT.slug}`);

    await expect(page.getByRole('heading', { level: 1, name: ROOT.name })).toBeVisible();
    await expect(page.getByText('High-performance browser networking')).toBeVisible();
    await expect(ticks(page)).toHaveCount(0);
    await expectNoSidewaysScroll(page);

    const missing = await page.goto('/skills/no-such-skill');
    expect(missing?.status()).toBe(404);
    expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
  });
});

test.describe('signed in as a student', () => {
  test.use({ storageState: STUDENT_SESSION });

  test('finishing the lessons of a skill opens the skills after it', async ({ page }) => {
    const errors = watchErrors(page);

    // Start from a known state, whatever an earlier run left behind.
    await page.goto(`/skills/${ROOT.slug}`);
    await setAllLessons(page, false);

    await page.goto('/trace/map');
    await expect(mapLinkTo(page, ROOT.slug)).toBeVisible();
    await expect(mapLinkTo(page, NEXT_SLUG)).toHaveCount(0);
    await expect(page.getByText(`Needs ${ROOT.name}`).first()).toBeVisible();
    await expectNoSidewaysScroll(page);

    try {
      await page.goto(`/skills/${ROOT.slug}`);
      await setAllLessons(page, true);
      await expect(page.getByText('Lessons finished')).toBeVisible();
      await expectNoSidewaysScroll(page);

      // The state came from the server, so it survives a full reload.
      await page.reload();
      await expect(ticks(page).first()).toHaveAttribute('aria-checked', 'true');

      await page.goto('/trace/map');
      await expect(mapLinkTo(page, NEXT_SLUG)).toBeVisible();

      // A locked skill further down still offers nothing to tick.
      await page.goto('/skills/typescript');
      await expect(page.getByText('Locked', { exact: true })).toBeVisible();
      await expect(ticks(page)).toHaveCount(0);
    } finally {
      // Put it back even if an assertion above failed.
      await page.goto(`/skills/${ROOT.slug}`);
      await setAllLessons(page, false);
    }

    // Un-ticking closes the next skill again.
    await page.goto('/trace/map');
    await expect(mapLinkTo(page, NEXT_SLUG)).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('the dashboard and the map count the same skills', async ({ page }) => {
    await page.goto('/trace/map');
    // The map arrives after the page does, so wait for it before counting.
    await expect(mapLinkTo(page, ROOT.slug)).toBeVisible();
    const onMap = await page.locator('section ol > li').count();
    expect(onMap).toBeGreaterThan(0);

    // The greeting is worded differently for a newcomer and a returning
    // learner. Both state the size of the path, which must match the map.
    await page.goto('/dashboard');
    const wording = new RegExp(`of ${onMap} skills proven|your path has ${onMap} skills`);
    await expect(page.getByText(wording).first()).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});
