import { expect, test, type Page } from '@playwright/test';
import {
  answerCard,
  newestPrompt,
  createLearners,
  dimPassedSkill,
  expectNoSidewaysScroll,
  forgetLearners,
  forgetPractice,
  seedPractice,
  signIn,
  watchErrors,
  type Learner,
} from './helpers';

// The real Sunday path (issueRelight and its answer) is covered by the database tests in
// src/app/api/play/dim.db.test.ts: the server decides the day, so a browser cannot reach it except on a real Sunday.
const tag = () => Math.random().toString(36).slice(2, 8);

let learners: Learner[] = [];
test.afterEach(async () => {
  await forgetLearners(learners);
  await forgetPractice(learners);
  learners = [];
});

/** A learner with one proven skill, dim, and signed in. */
async function dimLearner(page: Page, opts: { run?: number; due?: boolean; recalled?: boolean } = {}) {
  const [l] = (learners = await createLearners(tag(), ['Dusk']));
  await seedPractice(l, 3);
  const node = await dimPassedSkill(l, opts);
  await signIn(page, l.email);
  return { l, ...node };
}

/** Sunday cannot be faked in the browser: the server decides, so `GET /api/play/today` is edited. */
async function sunday(page: Page, open: boolean) {
  await page.route('**/api/play/today', async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, json: { ...(await res.json()), relightOpen: open } });
  });
}

const shot = (page: Page, name: string, project: string) =>
  page.screenshot({ path: `test-results/dim/${project}-${name}.png`, fullPage: true });

test('a dim node is drawn dim but still proven, on the map and on its page', async ({ page }, info) => {
  const errors = watchErrors(page);
  const { name, slug } = await dimLearner(page);
  await sunday(page, false);

  await page.goto('/trace/map');
  const node = page.getByRole('link', { name: `${name}, proven, needs a recall` });
  await expect(node).toBeVisible();
  const caption = node.getByText('dim, needs a recall');
  await expect(caption).toBeVisible();
  // The caption stays readable: its colour against the first solid background behind it is at least 4.5 to 1.
  const ratio = await caption.evaluate((el) => {
    const rgba = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) =>
      [r, g, b].reduce((s, v, i) => s + [0.2126, 0.7152, 0.0722][i] * (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4), 0);
    let bg = [255, 255, 255];
    for (let n: Element | null = el; n; n = n.parentElement) {
      const c = rgba(getComputedStyle(n).backgroundColor);
      if (c.length === 3 || (c.length === 4 && c[3] === 1)) {
        bg = c;
        break;
      }
    }
    const fg = rgba(getComputedStyle(el).color);
    const a = fg.length === 4 ? fg[3] : 1;
    const mixed = fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
    const [hi, lo] = [lum(mixed), lum(bg)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
  await expectNoSidewaysScroll(page);
  await node.screenshot({ path: `test-results/dim/${info.project.name}-map.png` });

  await page.goto(`/skills/${slug}`);
  const notice = page.getByRole('region', { name: 'This skill is dim' });
  await expect(notice).toContainText(/Two recalls in a row were missed or late, so it is dimmed until you recall it right 3 times in a row\./);
  await expect(notice).toContainText('While it is dim it counts half toward your Aura.');
  await expect(notice).toContainText(/Last recalled on \d+ \w+ \d{4}\./);
  await expect(notice).toContainText('relight round opens on Sunday');
  await expect(notice.getByRole('link', { name: 'Relight' })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shot(page, 'skill-not-sunday', info.project.name);

  await page.unroute('**/api/play/today');
  await sunday(page, true);
  await page.reload();
  await expect(page.getByRole('region', { name: 'This skill is dim' }).getByRole('link', { name: 'Relight' })).toBeVisible();
  await shot(page, 'skill-sunday', info.project.name);
  expect(errors).toEqual([]);
});

test('the relight page lists the dim node, read-only when it is not Sunday', async ({ page }, info) => {
  const errors = watchErrors(page);
  const { name } = await dimLearner(page, { run: 1 });
  await sunday(page, false);

  await page.goto('/spark/relight');
  await expect(page.getByRole('link', { name })).toBeVisible();
  await expect(page.getByText('1 of 3', { exact: true })).toBeVisible();
  await expect(page.getByText('Relight rounds open on Sunday')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Relight/ })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shot(page, 'relight-not-sunday', info.project.name);

  // The one line on the dashboard links here.
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: /1 proven skill is dim/ })).toHaveAttribute('href', '/spark/relight');
  await expectNoSidewaysScroll(page);
  expect(errors).toEqual([]);
});

test('on Sunday a 409 from the server is shown as its message', async ({ page }, info) => {
  const errors = watchErrors(page);
  const { name } = await dimLearner(page);
  await sunday(page, true);
  await page.route('**/api/play/prompts', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 409, json: { error: 'That is enough relight rounds for today.' } })
      : route.continue()
  );
  await page.goto('/spark/relight');
  await page.getByRole('button', { name: `Relight ${name}` }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'enough relight' })).toHaveText('That is enough relight rounds for today.');
  await expectNoSidewaysScroll(page);
  await shot(page, 'relight-409', info.project.name);
  await page.getByRole('button', { name: 'Back to the list' }).click();
  await expect(page.getByRole('button', { name: `Relight ${name}` })).toBeVisible();
  expect(errors.filter((e) => !/409/.test(e))).toEqual([]);
});

test('a due dim node gets its scheduled echo and can be answered', async ({ page }, info) => {
  const errors = watchErrors(page);
  // The node is due, so the server hands back its scheduled echo. The issue call is edited (relight removed),
  // so issueRelight does not run here: open, answer, verdict and the progress read are the real server.
  const { l, name } = await dimLearner(page, { due: true });
  await sunday(page, true);
  await page.route('**/api/play/prompts', async (route) => {
    const body = route.request().postDataJSON() as { relight?: boolean };
    expect(body.relight).toBe(true);
    delete body.relight;
    await route.continue({ postData: JSON.stringify(body) });
  });
  await page.goto('/spark/relight');
  await page.getByRole('button', { name: `Relight ${name}` }).click();

  const card = page.getByRole('group', { name: 'Current card', exact: true });
  await expect(card).toBeVisible();
  await expectNoSidewaysScroll(page);
  await answerCard(page); // option 1
  await card.getByRole('group', { name: 'How sure are you?' }).waitFor();
  await page.keyboard.press('s');
  // The stored key says whether option 1 was right: the verdict must agree.
  const key = (await newestPrompt(l, 'ECHO')).answer as { index: number };
  const verdict = page.getByRole('status').filter({ hasText: /^(Right|Not quite)/ });
  await expect(verdict).toHaveText(key.index === 0 ? /^Right/ : /^Not quite/);
  await expect(page.getByText(/^\d of 3 right in a row to relight it\.$/)).toBeVisible();
  await shot(page, 'relight-verdict', info.project.name);
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a dim node never recalled shows no last-recalled line', async ({ page }) => {
  const { slug } = await dimLearner(page, { recalled: false });
  await sunday(page, false);
  await page.goto(`/skills/${slug}`);
  const notice = page.getByRole('region', { name: 'This skill is dim' });
  await expect(notice).toContainText('The skill stays proven');
  await expect(notice).not.toContainText('Last recalled');
  await expect(notice).not.toContainText('No recall');
});

test('the real relight call gives a card on a real Sunday and its reason on any other day', async ({ page }) => {
  const { name } = await dimLearner(page);
  await sunday(page, true);
  await page.goto('/spark/relight');
  await page.getByRole('button', { name: `Relight ${name}` }).click();
  // Real POST: a real Sunday gives a card, any other day this message.
  const inIst = new Date(Date.now() + 5.5 * 3_600_000).getUTCDay();
  if (inIst === 0) await expect(page.getByRole('group', { name: 'Current card', exact: true })).toBeVisible();
  else await expect(page.getByRole('alert').filter({ hasText: 'Sundays' })).toHaveText('Relight rounds are open on Sundays.');
});

test('a learner with nothing dim gets an empty state, not a list', async ({ page }, info) => {
  const errors = watchErrors(page);
  learners = await createLearners(tag(), ['Plain']);
  await signIn(page, learners[0].email);
  await page.goto('/spark/relight');
  await expect(page.getByText('Nothing is dim')).toBeVisible();
  await expect(page.getByRole('link', { name: /proven skills? (is|are) dim/ })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await shot(page, 'relight-empty', info.project.name);
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: /dim/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});
