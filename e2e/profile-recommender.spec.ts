import { expect, test } from '@playwright/test';
import { Client } from 'pg';
import { STUDENT_EMAIL, STUDENT_SESSION, expectNoSidewaysScroll, watchErrors } from './helpers';

/** The root of the seeded tree: open for the seeded student, and a skill the claim test can use. */
const SKILL = { slug: 'web-platform', name: 'How the Web Actually Works' };

/**
 * Put the student's Section 4 state back to nothing: no details, no avatar,
 * no hours, no track, no claims. Run before and after each test, so a test
 * never depends on what another left behind. Plain SQL through pg, like the
 * other helpers; the suite only ever runs against a local database.
 */
async function resetStudentProfile(): Promise<void> {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    const { rows } = await db.query<{ id: string }>('SELECT id FROM "User" WHERE email = $1', [STUDENT_EMAIL]);
    const userId = rows[0]?.id;
    if (!userId) throw new Error(`Seeded student ${STUDENT_EMAIL} not found`);
    await db.query(
      `UPDATE "UserProfile"
          SET location = NULL, gender = NULL, pronouns = NULL, branch = NULL,
              avatar = NULL, "weeklyHours" = NULL, track = ARRAY[]::TEXT[]
        WHERE "userId" = $1`,
      [userId]
    );
    await db.query(
      `UPDATE "UserSkillProgress"
          SET "claimedLevel" = NULL, "placementScore" = NULL, "placedAt" = NULL
        WHERE "userId" = $1`,
      [userId]
    );
  } finally {
    await db.end();
  }
}

test.describe('profile, known skills and recommendations', () => {
  test.use({ storageState: STUDENT_SESSION });
  test.beforeEach(resetStudentProfile);
  test.afterEach(resetStudentProfile);

  test('personal details and a built avatar are saved and survive a reload', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/settings');

    await page.getByLabel('Location (optional)').fill('Pune, India');
    await page.getByLabel('Field of study (optional)').fill('Computer Science');
    await page.getByLabel('Gender (optional)').selectOption({ label: 'Prefer not to say' });
    await page.getByLabel('Pronouns (optional)').fill('they/them');
    await page.getByLabel('Hours per week (optional)').fill('9');
    await page.getByRole('button', { name: 'Save details' }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();

    await page.getByRole('group', { name: 'Hair', exact: true }).getByRole('button', { name: 'Bun' }).click();
    await page.getByRole('group', { name: 'Eyes', exact: true }).getByRole('button', { name: 'Happy' }).click();
    await page.getByRole('button', { name: 'Save avatar' }).click();
    await expect(page.getByText('Avatar saved')).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Location (optional)')).toHaveValue('Pune, India');
    await expect(page.getByLabel('Field of study (optional)')).toHaveValue('Computer Science');
    await expect(page.getByLabel('Gender (optional)')).toHaveValue('prefer_not_to_say');
    await expect(page.getByLabel('Pronouns (optional)')).toHaveValue('they/them');
    await expect(page.getByLabel('Hours per week (optional)')).toHaveValue('9');
    await expect(page.getByRole('group', { name: 'Hair', exact: true }).getByRole('button', { name: 'Bun' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(page.getByRole('group', { name: 'Eyes', exact: true }).getByRole('button', { name: 'Happy' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // The preview and the rail draw the same saved description, at two sizes.
    const preview = page.getByRole('img', { name: 'Avatar preview' });
    const rail = page.getByRole('img', { name: 'Your avatar' });
    await expect(preview).toBeVisible();
    await expect(rail).toBeAttached();
    expect(await rail.innerHTML()).toBe(await preview.innerHTML());

    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('a claimed skill stays claimed and the skill page offers to prove it', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/settings');

    const toggle = page.getByRole('button', { name: new RegExp(`^${SKILL.name}`) });
    await toggle.click();
    await page.getByRole('group', { name: `Your level in ${SKILL.name}` }).getByRole('button', { name: 'Intermediate' }).click();
    await page.getByRole('button', { name: 'Save skills' }).click();
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible();

    await page.reload();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(
      page.getByRole('group', { name: `Your level in ${SKILL.name}` }).getByRole('button', { name: 'Intermediate' })
    ).toHaveAttribute('aria-pressed', 'true');

    // The check itself is not sat here: its limits make a browser run flaky, and it has handler tests.
    await page.goto(`/skills/${SKILL.slug}`);
    await expect(page.getByText(/Prove it in 5 questions/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start the check' })).toBeVisible();
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('a recommended skill goes on the track and becomes the next move, and the plan follows the hours', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto('/trace');

    const panel = page.locator('section', { has: page.getByText('Recommended for you', { exact: true }) });
    const first = panel.locator('li').first();
    await expect(first).toBeVisible();
    const name = (await first.getByRole('link').innerText()).trim();
    await expect(first).toContainText('about');
    await expect(first).toContainText(/Matches your interest|You started this|Leads to|Ready for you now/);

    await first.getByRole('button', { name: 'Add to my track' }).click();
    await expect(first.getByRole('button', { name: 'Remove' })).toBeVisible();
    await expect(page.getByRole('button', { name: `Remove ${name}` })).toBeVisible();

    await page.goto('/dashboard');
    await expect(page.getByText('Your next move')).toBeVisible();
    await expect(page.getByText(`Start ${name}`).or(page.getByText(`Continue ${name}`))).toBeVisible();
    await expect(page.getByText('On your track')).toBeVisible();

    await page.goto('/trace');
    await page.getByRole('button', { name: `Remove ${name}` }).click();
    await expect(page.getByText(/Add skills from the list to set your own order/)).toBeVisible();

    // The plan: three month columns, and a sentence that follows the weekly hours.
    const plan = page.locator('section', { has: page.getByText('Your plan', { exact: true }) });
    for (const label of ['1 month', '3 months', '6 months']) {
      await expect(plan.getByRole('heading', { name: label, exact: true })).toBeVisible();
    }
    // Headings alone would pass with empty columns: the seeded learner has skills left.
    await expect(plan.getByRole('link').first()).toBeVisible();
    await expect(plan.getByText(/^At 6 hours a week/)).toBeVisible();
    await plan.getByLabel('Hours a week').fill('12');
    await plan.getByRole('button', { name: 'Update' }).click();
    await expect(plan.getByText(/^At 12 hours a week/)).toBeVisible();

    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });
});
