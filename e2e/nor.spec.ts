import { expect, test, type Page, type Route } from '@playwright/test';
import {
  NOTE_LESSON,
  STUDENT_SESSION,
  expectNoSidewaysScroll,
  forgetLessonPractice,
  lessonFacts,
} from './helpers';

test.use({ storageState: STUDENT_SESSION });

const LONG_LINE = `const value = ${'aVeryLongIdentifierName + '.repeat(14)}1;`;
const STORED = [
  { id: 's1', role: 'user', content: 'How do I loop?' },
  {
    id: 's2',
    role: 'assistant',
    content: `Try these:\n\n- a **for** loop\n- a [guide](https://example.com/loops)\n\n\`\`\`js\n${LONG_LINE}\n\`\`\``,
  },
];

interface Fake {
  bodies: { context: { path: string; code?: unknown } }[];
  deletes: number;
}

/** Fakes the chat endpoint: CI has no AI provider. */
async function fakeNor(
  page: Page,
  opts: { mode?: 'ASSIST' | 'ASSESSMENT'; history?: typeof STORED; offline?: boolean } = {}
): Promise<Fake> {
  const fake: Fake = { bodies: [], deletes: 0 };
  let history = opts.history ?? [];
  await page.route('**/api/ai/chat', async (route: Route) => {
    const method = route.request().method();
    if (method === 'GET')
      return route.fulfill({ json: { mode: opts.mode ?? 'ASSIST', messages: history } });
    if (method === 'DELETE') {
      fake.deletes += 1;
      history = [];
      return route.fulfill({ json: { ok: true } });
    }
    fake.bodies.push(route.request().postDataJSON());
    if (opts.offline) return route.fulfill({ status: 503, json: { error: 'No AI' } });
    const frames = [{ mode: opts.mode ?? 'ASSIST' }, { content: 'Hello ' }, { content: 'there.' }];
    return route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'text/event-stream' },
      body: [...frames.map((f) => `data: ${JSON.stringify(f)}\n\n`), 'data: [DONE]\n\n'].join(''),
    });
  });
  return fake;
}

async function openNor(page: Page, path = '/dashboard') {
  await page.goto(path);
  await page.getByRole('button', { name: 'Ask Nor' }).click();
  return page.getByRole('dialog', { name: /Nor, the North assistant/ });
}

test.describe('Nor panel', () => {
  test('shows stored history as Markdown and keeps code inside the page', async ({ page }) => {
    await fakeNor(page, { history: STORED });
    const panel = await openNor(page);
    await expect(panel.getByText('How do I loop?')).toBeVisible();
    // Message rows are list items too, so look for the Markdown bullet inside a row.
    await expect(panel.locator('li li').filter({ hasText: 'a for loop' })).toBeVisible();
    await expect(panel.getByRole('link', { name: 'guide' })).toHaveAttribute('href', /example\.com/);
    await expect(panel.locator('pre')).toContainText('aVeryLongIdentifierName');
    await expectNoSidewaysScroll(page);
    const box = await panel.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  });

  test('sending streams a reply and carries the page path', async ({ page }) => {
    const fake = await fakeNor(page);
    const panel = await openNor(page);
    await panel.getByPlaceholder('Ask Nor').fill('Hi Nor');
    await panel.getByRole('button', { name: 'Send' }).click();
    await expect(panel.getByText('Hello there.')).toBeVisible();
    expect(fake.bodies).toHaveLength(1);
    expect(fake.bodies[0].context.path).toBe('/dashboard');
    expect(fake.bodies[0].context.code).toBeUndefined();
    await expect(panel.getByRole('switch')).toHaveCount(0);
  });

  test('the code switch is on by default and off removes the code', async ({ page }) => {
    const fake = await fakeNor(page);
    await page.goto('/prove/code/sum-array');
    await expect(page.locator('.view-lines').first()).toContainText(/\w/, { timeout: 30_000 });
    await page.getByRole('button', { name: 'Ask Nor' }).click();
    const panel = page.getByRole('dialog', { name: /Nor, the North assistant/ });
    const toggle = panel.getByRole('switch', { name: 'Include my code' });
    await expect(toggle).toHaveAttribute('aria-checked', 'true');

    await panel.getByPlaceholder('Ask Nor').fill('first');
    await panel.getByRole('button', { name: 'Send' }).click();
    await expect(panel.getByText('Hello there.')).toBeVisible();
    expect(fake.bodies[0].context.path).toBe('/prove/code/sum-array');
    expect(fake.bodies[0].context.code).toBeTruthy();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await panel.getByPlaceholder('Ask Nor').fill('second');
    await panel.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => fake.bodies.length).toBe(2);
    expect(fake.bodies[1].context.code).toBeUndefined();
  });

  test('the test chip shows only in assessment mode', async ({ page }) => {
    await fakeNor(page, { mode: 'ASSESSMENT' });
    const panel = await openNor(page);
    await expect(panel.getByText('Test open: hints only')).toBeVisible();
    await page.unroute('**/api/ai/chat');
    await fakeNor(page, { mode: 'ASSIST' });
    await page.reload();
    await page.getByRole('button', { name: 'Ask Nor' }).click();
    await expect(page.getByText('reads your real progress')).toBeVisible();
    await expect(page.getByText('Test open: hints only')).toHaveCount(0);
  });

  test('clearing asks first, deletes once and empties the log', async ({ page }) => {
    const fake = await fakeNor(page, { history: STORED });
    const panel = await openNor(page);
    await expect(panel.getByText('How do I loop?')).toBeVisible();
    await panel.getByRole('button', { name: 'Clear my conversation with Nor' }).click();
    await expect(panel.getByText('Delete this conversation?')).toBeVisible();
    expect(fake.deletes).toBe(0);
    await panel.getByRole('button', { name: 'Clear it' }).click();
    await expect(panel.getByText('How do I loop?')).toHaveCount(0);
    expect(fake.deletes).toBe(1);
    await expect(panel.getByRole('list', { name: 'Conversation with Nor' })).toHaveCount(0);
  });

  test('a 503 shows the offline sentence', async ({ page }) => {
    await fakeNor(page, { offline: true });
    const panel = await openNor(page);
    await panel.getByPlaceholder('Ask Nor').fill('anyone there?');
    await panel.getByRole('button', { name: 'Send' }).click();
    await expect(panel.getByText(/not connected to an AI provider/)).toBeVisible();
  });
});

test.describe('Say it straight marking', () => {
  async function explainWith(page: Page, response: object) {
    const facts = await lessonFacts(NOTE_LESSON.slug, NOTE_LESSON.key);
    await forgetLessonPractice(facts.id);
    await page.route('**/api/lessons/*/explain', (route) => route.fulfill({ json: response }));
    await page.goto(`/skills/${NOTE_LESSON.slug}/lessons/${NOTE_LESSON.key}`);
    const section = page.getByRole('region', { name: 'Say it straight' });
    await section.getByRole('textbox', { name: 'Your explanation' }).fill('My own words here.');
    await section.getByRole('button', { name: 'Show the model answer' }).click();
    return { section, id: facts.id };
  }

  test('a pass shows the mark and XP without the self-check', async ({ page }) => {
    const { section, id } = await explainWith(page, {
      modelAnswer: 'The model answer.',
      text: 'My own words here.',
      xp: 5,
      ai: { score: 90, passed: true, feedback: 'Clear and correct.' },
    });
    try {
      await expect(section.getByText("North's mark: 90/100")).toBeVisible();
      await expect(section.getByText('+5 XP')).toBeVisible();
      await expect(section.getByRole('button', { name: 'I got it' })).toHaveCount(0);
      await expectNoSidewaysScroll(page);
    } finally {
      await forgetLessonPractice(id);
    }
  });

  test('a fail shows the mark, the model answer and the self-check', async ({ page }) => {
    const { section, id } = await explainWith(page, {
      modelAnswer: 'The model answer.',
      text: 'My own words here.',
      xp: 0,
      ai: { score: 30, passed: false, feedback: 'Missing the main idea.' },
    });
    try {
      await expect(section.getByText("North's mark: 30/100")).toBeVisible();
      await expect(section.getByText('The model answer.')).toBeVisible();
      await expect(section.getByRole('button', { name: 'I got it' })).toBeVisible();
    } finally {
      await forgetLessonPractice(id);
    }
  });

  test('without AI there is no mark', async ({ page }) => {
    const { section, id } = await explainWith(page, {
      modelAnswer: 'The model answer.',
      text: 'My own words here.',
      xp: 0,
    });
    try {
      await expect(section.getByText('The model answer.')).toBeVisible();
      await expect(section.getByText(/North's mark/)).toHaveCount(0);
      await expect(section.getByRole('button', { name: 'I got it' })).toBeVisible();
    } finally {
      await forgetLessonPractice(id);
    }
  });
});
