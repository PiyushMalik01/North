import { expect, test, type Page } from '@playwright/test';
import { createLearners, forgetLearners, learnerPage, signIn, type Learner } from './helpers';

// Unique per run, so a crashed run or a parallel one never touches another's rows.
const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  learners = [];
});

// Two browsers, and messages arrive by polling every few seconds.
test.describe.configure({ timeout: 90_000 });
const POLL = { timeout: 20_000 };

/** On a phone an open conversation replaces the list; go back to it. */
async function showList(page: Page): Promise<void> {
  // Below md the open conversation has a Back button; waiting for it, not peeking, lets a slow render finish.
  if ((page.viewportSize()?.width ?? 1280) < 768) await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: 'New chat' }).first()).toBeVisible();
}

async function pick(page: Page, ...people: Learner[]): Promise<void> {
  for (const p of people) {
    await page.getByLabel('Find people').fill(p.name);
    await page.getByRole('checkbox', { name: p.name }).check();
  }
}

async function startChat(page: Page, ...people: Learner[]): Promise<void> {
  await page.getByRole('button', { name: 'New chat' }).first().click();
  await pick(page, ...people);
  if (people.length > 1) await page.getByLabel('Group name').fill('Study crew');
  await page.getByRole('button', { name: people.length > 1 ? 'Start group' : 'Start chat' }).click();
}

const messages = (page: Page) => page.getByRole('log', { name: 'Conversation' });
const thread = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(name) });

async function send(page: Page, text: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Message' }).fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
}

test('a direct chat: A starts it and sends, B sees the thread and the message', async ({ page, browser }) => {
  const t = tag();
  const [a, b] = (learners = await createLearners(t, ['Alder', 'Birch']));
  await signIn(page, a.email);
  await page.goto('/huddle/chat');
  await startChat(page, b);
  await send(page, `hello ${t}`);
  await expect(messages(page).getByText(`hello ${t}`)).toBeVisible();

  const other = await learnerPage(browser, page, b.email);
  try {
    await other.goto('/huddle/chat');
    await thread(other, a.name).click();
    await expect(messages(other).getByText(`hello ${t}`)).toBeVisible(POLL);
  } finally {
    await other.context().close();
  }
});

test('starting a chat with the same person again opens the same thread', async ({ page }) => {
  const t = tag();
  const [a, b] = (learners = await createLearners(t, ['Alder', 'Birch']));
  await signIn(page, a.email);
  await page.goto('/huddle/chat');
  await startChat(page, b);
  await send(page, `hello ${t}`);
  await expect(messages(page).getByText(`hello ${t}`)).toBeVisible();

  await showList(page);
  await startChat(page, b);
  await expect(messages(page).getByText(`hello ${t}`)).toBeVisible();
  await showList(page);
  await expect(thread(page, b.name)).toHaveCount(1);
});

test('blocking turns messages off for the sender, and unblocking from New chat turns them back on', async ({
  page,
  browser,
}) => {
  const t = tag();
  const [a, b] = (learners = await createLearners(t, ['Alder', 'Birch']));
  await signIn(page, a.email);
  await page.goto('/huddle/chat');
  await startChat(page, b);
  await send(page, `hello ${t}`);
  await expect(messages(page).getByText(`hello ${t}`)).toBeVisible();

  const other = await learnerPage(browser, page, b.email);
  try {
    await other.goto('/huddle/chat');
    await thread(other, a.name).click();
    await expect(messages(other).getByText(`hello ${t}`)).toBeVisible(POLL);

    await page.getByRole('button', { name: 'Chat options' }).click();
    await page.getByRole('menuitem', { name: 'Block' }).click();
    await expect(page.getByText('Messages are off. You blocked this person.')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Message' })).toHaveCount(0);

    // B is told nothing about why, and keeps what they typed.
    await other.getByRole('textbox', { name: 'Message' }).fill(`blocked ${t}`);
    await other.getByRole('button', { name: 'Send' }).click();
    await expect(other.getByText('You cannot do that.')).toBeVisible();
    await expect(other.getByRole('textbox', { name: 'Message' })).toHaveValue(`blocked ${t}`);

    await showList(page);
    await page.getByRole('button', { name: 'New chat' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('region', { name: 'Blocked people' })).toContainText(b.name);
    await dialog.getByRole('button', { name: 'Unblock' }).click();
    await expect(dialog.getByRole('region', { name: 'Blocked people' })).toHaveCount(0);
    await page.keyboard.press('Escape');

    await other.getByRole('button', { name: 'Send' }).click();
    await expect(other.getByRole('textbox', { name: 'Message' })).toHaveValue('');
    await expect(messages(other).getByText(`blocked ${t}`)).toBeVisible();
  } finally {
    await other.context().close();
  }
});

test('A starts a group with B and C, then leaves it: gone for A, still there for B', async ({ page, browser }) => {
  const t = tag();
  const [a, b, c] = (learners = await createLearners(t, ['Alder', 'Birch', 'Cedar']));
  await signIn(page, a.email);
  await page.goto('/huddle/chat');
  await startChat(page, b, c);
  await expect(page.getByRole('button', { name: 'Chat options' })).toBeVisible();
  // The group must be on screen before leaving, or "gone afterwards" proves nothing.
  await expect(page.getByText('Study crew').locator('visible=true').first()).toBeVisible();

  await page.getByRole('button', { name: 'Chat options' }).click();
  await page.getByRole('menuitem', { name: 'Leave chat' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Leave chat' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(thread(page, 'Study crew')).toHaveCount(0);

  const other = await learnerPage(browser, page, b.email);
  try {
    await other.goto('/huddle/chat');
    await expect(thread(other, 'Study crew')).toBeVisible();
  } finally {
    await other.context().close();
  }
});
