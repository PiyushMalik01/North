import { expect, test, type Page } from '@playwright/test';
import { ADMIN_SESSION, expectNoSidewaysScroll, forgetE2ePapers, watchErrors } from './helpers';

test.use({ storageState: ADMIN_SESSION });

test.beforeEach(forgetE2ePapers);
test.afterAll(forgetE2ePapers);

const TITLE = 'E2E admin paper';
const question = (page: Page, n: number) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: `Question ${n}`, exact: true }) });

/** Makes an unpublished paper for the DSA subject and lands on its editor. */
async function createPaper(page: Page): Promise<void> {
  await page.goto('/admin/papers/new');
  await page.getByLabel('Slug').fill(`e2e-paper-${Date.now()}`);
  await page.getByLabel('Subject', { exact: true }).selectOption({ label: 'Data Structures and Algorithms' });
  await page.getByLabel('Title').fill(TITLE);
  await page.getByRole('button', { name: 'Create paper' }).click();
  await expect(page.getByRole('heading', { name: 'Edit paper' })).toBeVisible();
}

/** Question 1: a choice question with three options, the second one keyed. */
async function addChoice(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Add question' }).click();
  const q = question(page, 1);
  await q.getByLabel('Question (plain text)').fill('Which structure gives first in, first out?');
  await q.getByRole('button', { name: 'Add option' }).click();
  await q.getByRole('textbox', { name: 'Option 1', exact: true }).fill('Stack');
  await q.getByRole('textbox', { name: 'Option 2', exact: true }).fill('Queue');
  await q.getByRole('textbox', { name: 'Option 3', exact: true }).fill('Tree');
  await q.getByRole('radio', { name: 'Option 2 is correct' }).check();
}

test('an admin writes a paper with a choice and a written question, saves it and deletes it', async ({ page }) => {
  const errors = watchErrors(page);
  await createPaper(page);
  await addChoice(page);

  await page.getByRole('button', { name: 'Add question' }).click();
  const written = question(page, 2);
  await written.getByLabel('Kind').selectOption('WRITTEN');
  await written.getByLabel('Question (plain text)').fill('Explain why a queue is not a stack.');
  await written.getByRole('textbox', { name: 'Rubric point 1' }).fill('Says a queue removes the oldest item.');
  await written.getByLabel('Model explanation').fill('A queue is first in, first out; a stack is last in, first out.');
  await expectNoSidewaysScroll(page);

  await page.getByRole('button', { name: 'Save paper' }).click();
  await expect(page.getByText('Unsaved changes')).toHaveCount(0);

  await page.reload();
  await expect(page.getByLabel('Title')).toHaveValue(TITLE);
  await expect(page.getByRole('heading', { name: 'Questions (2)' })).toBeVisible();
  await expect(question(page, 1).getByLabel('Question (plain text)')).toHaveValue('Which structure gives first in, first out?');
  await expect(question(page, 1).getByRole('radio', { name: 'Option 2 is correct' })).toBeChecked();
  await expect(question(page, 2).getByRole('textbox', { name: 'Rubric point 1' })).toHaveValue('Says a queue removes the oldest item.');

  await page.getByRole('button', { name: 'Delete paper' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Delete this paper?' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Delete for good' }).click();
  await expect(page).toHaveURL(/\/admin\/papers$/);
  await expect(page.getByRole('link', { name: TITLE, exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('removing the keyed option blocks Save until a correct option is marked', async ({ page }) => {
  await createPaper(page);
  await addChoice(page);
  await page.getByRole('button', { name: 'Save paper' }).click();
  await expect(page.getByText('Unsaved changes')).toHaveCount(0);

  await question(page, 1).getByRole('button', { name: 'Remove option 2' }).click();
  await page.getByRole('button', { name: 'Save paper' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Question 1: mark the correct option.' })).toBeVisible();

  await question(page, 1).getByRole('radio', { name: 'Option 1 is correct' }).check();
  await page.getByRole('button', { name: 'Save paper' }).click();
  await expect(page.getByText('Unsaved changes')).toHaveCount(0);
});

test('the paper list and the AI question queue load', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/admin/papers');
  await expect(page.getByRole('heading', { name: 'Past papers' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'New paper' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'North practice paper: Data Structures and Algorithms' })).toBeVisible();

  await page.getByRole('link', { name: 'AI question queue' }).click();
  await expect(page).toHaveURL(/\/admin\/papers\/drafts$/);
  await expect(page.getByRole('heading', { name: 'AI question queue' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pending' })).toHaveAttribute('aria-pressed', 'true');
  // No draft is made here: AI is not connected in CI, so the queue is empty unless a draft was left behind.
  await expect(page.getByText('Nothing pending here.').or(page.getByRole('button', { name: 'Reject', exact: true }).first())).toBeVisible();
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});
