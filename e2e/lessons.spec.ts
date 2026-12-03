import { expect, test } from '@playwright/test';
import {
  ADMIN_SESSION,
  NOTE_LESSON,
  STUDENT_SESSION,
  VIDEO_LESSON,
  expectNoSidewaysScroll,
  forgetLessonPractice,
  lessonFacts,
  watchErrors,
} from './helpers';

const lessonUrl = ({ slug, key }: { slug: string; key: string }) => `/skills/${slug}/lessons/${key}`;

test.describe('signed in as a student', () => {
  test.use({ storageState: STUDENT_SESSION });

  test('a lesson opens from the skill page and shows the note and its label', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/skills/${NOTE_LESSON.slug}`);
    await page.locator(`a[href="${lessonUrl(NOTE_LESSON)}"]`).click();

    await expect(page).toHaveURL(new RegExp(`${NOTE_LESSON.key}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Written by North')).toBeVisible();
    // The Markdown note is rendered, not shown as raw source.
    await expect(page.locator('h2, h3').first()).toBeVisible();
    await expect(page.getByText(/^#{1,3} /)).toHaveCount(0);
    await expect(page.locator('iframe')).toHaveCount(0);
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test('a video lesson embeds the privacy-friendly player', async ({ page }) => {
    await page.goto(lessonUrl(VIDEO_LESSON));
    const frame = page.locator('iframe[src^="https://www.youtube-nocookie.com/embed/"]');
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute('title', /.+/);
    await expectNoSidewaysScroll(page);
  });

  test('answering the checkpoint shows the result, and the first answer sticks', async ({ page }) => {
    const facts = await lessonFacts(NOTE_LESSON.slug, NOTE_LESSON.key);
    const checkpoint = facts.checkpoint;
    if (!checkpoint) throw new Error('The seeded note has no checkpoint');
    await forgetLessonPractice(facts.id);
    try {
      await page.goto(lessonUrl(NOTE_LESSON));
      const section = page.getByRole('region', { name: 'Checkpoint' });
      const buttons = section.getByRole('button');
      await expect(buttons).toHaveCount(checkpoint.options.length);
      // Nothing says which option is right before the learner picks.
      await expect(section.getByLabel('Correct answer')).toHaveCount(0);

      const right = checkpoint.answerIndex;
      await buttons.nth(right).click();
      await expect(section.getByRole('status')).toContainText('Correct');
      await expect(section.getByRole('status')).toContainText('+2 XP');
      await expect(section.getByLabel('Correct answer')).toHaveCount(1);

      // A second pick changes nothing, and a reload shows the stored answer.
      // aria-disabled buttons are not clickable for Playwright, so force it: the page must still ignore the pick.
      await buttons.nth((right + 1) % checkpoint.options.length).click({ force: true });
      await expect(section.getByRole('status')).toContainText('Correct');
      await page.reload();
      await expect(section.getByRole('status')).toContainText('Correct');
      await expect(section.getByRole('status')).not.toContainText('XP');
    } finally {
      await forgetLessonPractice(facts.id);
    }
  });

  test('Say it straight blocks paste, reveals the model answer, and pays once', async ({ page }) => {
    const facts = await lessonFacts(NOTE_LESSON.slug, NOTE_LESSON.key);
    if (!facts.modelAnswer) throw new Error('The seeded note has no model answer');
    await forgetLessonPractice(facts.id);
    try {
      await page.goto(lessonUrl(NOTE_LESSON));
      const section = page.getByRole('region', { name: 'Say it straight' });
      const box = section.getByRole('textbox', { name: 'Your explanation' });
      await expect(box).toBeVisible();
      // The model answer is not in the page until the learner submits.
      expect(await page.content()).not.toContain(facts.modelAnswer);

      const prevented = await box.evaluate((el) => {
        const event = new Event('paste', { bubbles: true, cancelable: true });
        return !el.dispatchEvent(event);
      });
      expect(prevented, 'paste is blocked').toBe(true);

      await box.fill('Requests go out, the server answers, and the browser draws the page.');
      await section.getByRole('button', { name: 'Show the model answer' }).click();
      await expect(section.getByText('Model answer')).toBeVisible();
      await expect(section.getByText(facts.modelAnswer)).toBeVisible();
      await expect(box).toHaveJSProperty('readOnly', true);

      await section.getByRole('button', { name: 'I got it' }).click();
      await expect(section.getByText('Nice.')).toBeVisible();
      await expect(section.getByText('+2 XP')).toBeVisible();
      await expectNoSidewaysScroll(page);
    } finally {
      await forgetLessonPractice(facts.id);
    }
  });

  test('helpful feedback saves and survives a reload', async ({ page }) => {
    const facts = await lessonFacts(NOTE_LESSON.slug, NOTE_LESSON.key);
    await forgetLessonPractice(facts.id);
    try {
      await page.goto(lessonUrl(NOTE_LESSON));
      const section = page.getByRole('region', { name: 'Was this helpful?' });
      const helpful = section.getByRole('button', { name: 'Helpful', exact: true });
      await helpful.click();
      await expect(helpful).toHaveAttribute('aria-pressed', 'true');
      await expect(section.getByText('Thanks')).toBeVisible();

      await page.reload();
      await expect(
        page.getByRole('region', { name: 'Was this helpful?' }).getByRole('button', { name: 'Helpful', exact: true })
      ).toHaveAttribute('aria-pressed', 'true');
    } finally {
      await forgetLessonPractice(facts.id);
    }
  });
});

test.describe('signed in as an admin', () => {
  test.use({ storageState: ADMIN_SESSION });

  test('the lessons review queue opens', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/admin/lessons');
    await expect(page.getByRole('heading', { name: 'Lessons', exact: true })).toBeVisible();
    await expect(page.getByText('Review AI drafts and lessons learners keep marking unhelpful.')).toBeVisible();
    // Either an empty queue or cards: the load must have finished one way or the other.
    await expect(page.getByText('No lessons need review.').or(page.getByRole('button', { name: /publish|keep/i }).first())).toBeVisible();
    await expectNoSidewaysScroll(page);
    expect(errors).toEqual([]);
  });
});

test('a signed-out visitor reads the note but sees no checkpoint', async ({ page }) => {
  await page.goto(lessonUrl(NOTE_LESSON));
  await expect(page.getByText('Written by North')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Checkpoint' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Say it straight' })).toHaveCount(0);
});
