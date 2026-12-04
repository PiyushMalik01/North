import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { prisma } from '@/lib/prisma';
import { GET as getToday } from './today/route';
import { POST as postIssue } from './prompts/route';
import { POST as postPrompt } from './prompts/[id]/route';
import { GET as getOneShot, POST as postOneShot } from './oneshot/route';
import { PREDICT_ITEMS } from '@/lib/play/items';
import { playDayStart } from '@/lib/play/rules';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import type { AnswerResult, OneShotDTO, PlayToday } from '@/lib/play/types';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const issue = (body: unknown) => postIssue(jsonRequest('/api/play/prompts', body), NO_PARAMS);
const act = (id: string, body: unknown) =>
  postPrompt(jsonRequest(`/api/play/prompts/${id}`, body), ctx(id));
const answer = (id: string, response: unknown) => act(id, { action: 'answer', response });
const readOne = async () => (await getOneShot(getRequest('/api/play/oneshot'), NO_PARAMS)).json();
const guess = async (text: unknown, number?: number) =>
  postOneShot(
    jsonRequest('/api/play/oneshot', { guess: text, number: number ?? ((await readOne()) as OneShotDTO).number }),
    NO_PARAMS
  );
const today = async () =>
  (await getToday(getRequest('/api/play/today'), NO_PARAMS)).json() as Promise<PlayToday>;

beforeEach(() => {
  const noon = playDayStart(new Date()).getTime() + 12 * HOUR;
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(noon);
});
afterEach(() => vi.useRealTimers());

/** A tree with a `js-modern` node, open or locked behind an unfinished node. */
async function jsNode(locked = false) {
  const tree = await prisma.skillTree.create({
    data: {
      // Play items name slugs of the primary skill tree.
      slug: PRIMARY_TREE_SLUG,
      name: 'T',
      description: 'T',
      category: 'Test',
      published: true,
    },
  });
  const make = (slug: string) =>
    prisma.skillNode.create({
      data: {
        slug,
        name: slug,
        description: 'd',
        estimatedHours: 1,
        difficulty: 'BEGINNER',
        treeId: tree.id,
      },
    });
  const js = await make('js-modern');
  if (locked) {
    const gate = await make('gate');
    await prisma.skillPrerequisite.create({ data: { skillId: js.id, prerequisiteId: gate.id } });
  }
  return js;
}

async function learner(locked = false) {
  const user = await createUser();
  signInAs(user);
  return { user, js: await jsNode(locked) };
}

async function issued(body: unknown): Promise<string> {
  const res = await issue(body);
  expect(res.status).toBe(200);
  return ((await res.json()) as { promptId: string }).promptId;
}

const stored = (id: string) => prisma.playPrompt.findUniqueOrThrow({ where: { id } });

/** The right answer of a stored swipe round, read from the server key. */
async function swipeAnswer(id: string, wrong = 0) {
  const { answer: key } = await stored(id);
  const lines = (key as { lines: { id: string; valid: boolean }[] }).lines;
  return { valid: Object.fromEntries(lines.map((l, i) => [l.id, i < wrong ? !l.valid : l.valid])) };
}

describe('authored candidates', () => {
  // One test per tree: the primary tree slug is unique, so a test builds it once.
  it('give nothing while the skill is locked', async () => {
    await learner(true);
    for (const kind of ['PREDICT', 'BUG_HUNT', 'PARSONS', 'WAIT_FOR_IT', 'SWIPE_SORT', 'EVENT_LOOP', 'BIG_O', 'REGEX']) {
      expect((await issue({ kind })).status, kind).toBe(409);
    }
  });

  it('give cards once the skill is open', async () => {
    await learner();
    for (const kind of ['PREDICT', 'BUG_HUNT', 'PARSONS', 'WAIT_FOR_IT', 'SWIPE_SORT', 'EVENT_LOOP', 'BIG_O', 'REGEX']) {
      expect((await issue({ kind })).status, kind).toBe(200);
    }
  });

  it('keep the answer out of the stored payload and hand over the window', async () => {
    await learner();
    const id = await issued({ kind: 'PREDICT' });
    const p = await stored(id);
    expect(p.windowMs).toBe(15_000);
    const payload = JSON.stringify(p.payload);
    expect(payload).not.toContain('explanation');
    expect(Object.keys(p.payload as object).sort()).toEqual(['code', 'options', 'title']);
  });
});

describe('the swipe pool', () => {
  it('pays one round a play day, then nothing', async () => {
    await learner();
    const first = await issued({ kind: 'SWIPE_SORT' });
    await act(first, { action: 'open' });
    const res = (await (await answer(first, await swipeAnswer(first))).json()) as AnswerResult;
    expect(res).toMatchObject({ correct: true, xp: 3 });
    const second = await issued({ kind: 'SWIPE_SORT' });
    await act(second, { action: 'open' });
    const again = (await (await answer(second, await swipeAnswer(second))).json()) as AnswerResult;
    expect(again).toMatchObject({ correct: true, xp: 0 });
  });
});

describe('the Parsons retry', () => {
  /** A missed Parsons card of today. */
  async function missed() {
    const id = await issued({ kind: 'PARSONS' });
    await act(id, { action: 'open' });
    const res = (await (await answer(id, { order: [] })).json()) as AnswerResult;
    expect(res.correct).toBe(false);
    expect(res.reveal).toEqual({ firstWrong: 0 });
    return id;
  }

  /** The right order of a stored card, read from the server key. */
  const right = async (id: string) =>
    ((await stored(id)).answer as { accepted: string[][] }).accepted[0];

  it('pays 2 once, untimed, and shows the solution', async () => {
    await learner();
    const id = await missed();
    const retry = await issued({ kind: 'PARSONS', retryOf: id });
    const opened = (await (await act(retry, { action: 'open' })).json()) as { windowMs: number | null };
    expect(opened.windowMs).toBeNull();
    const res = (await (await answer(retry, { order: await right(retry) })).json()) as AnswerResult;
    expect(res).toMatchObject({ correct: true, xp: 2 });
    expect(res.reveal).toHaveProperty('solution');
    expect((await issue({ kind: 'PARSONS', retryOf: id })).status).toBe(409);
    expect((await issue({ kind: 'PARSONS', retryOf: retry })).status).toBe(409);
  });

  it('is refused for a hit, a stranger, an unanswered card and another day', async () => {
    const { user } = await learner();
    const hit = await issued({ kind: 'PARSONS' });
    await act(hit, { action: 'open' });
    await answer(hit, { order: await right(hit) });
    expect((await issue({ kind: 'PARSONS', retryOf: hit })).status).toBe(409);

    const open = await issued({ kind: 'PARSONS' });
    expect((await issue({ kind: 'PARSONS', retryOf: open })).status).toBe(409);

    const miss = await missed();
    const other = await createUser();
    signInAs(other);
    expect((await issue({ kind: 'PARSONS', retryOf: miss })).status).toBe(409);
    signInAs(user);
    expect((await issue({ kind: 'PARSONS', retryOf: 'nope' })).status).toBe(409);

    vi.setSystemTime(Date.now() + DAY);
    expect((await issue({ kind: 'PARSONS', retryOf: miss })).status).toBe(409);
  });

  it('is paid by the missed card it points to: a normal repeat pays nothing, a retry across midnight pays 2', async () => {
    const { user } = await learner();
    const id = await missed();
    const original = await stored(id);

    // The same item dealt again as a normal card is not a retry.
    const repeat = await prisma.playPrompt.create({
      data: {
        userId: user.id,
        kind: 'PARSONS',
        ref: original.ref,
        variant: 1,
        day: original.day,
        payload: original.payload as object,
        answer: original.answer as object,
        issuedAt: new Date(),
        windowMs: null,
      },
    });
    const rightOrder = ((original.answer as { accepted: string[][] }).accepted[0]);
    const paid = (await (await answer(repeat.id, { order: rightOrder })).json()) as AnswerResult;
    expect(paid).toMatchObject({ correct: true, xp: 0 });

    // A retry issued today and answered after IST midnight still pays 2, once.
    await prisma.playPrompt.delete({ where: { id: repeat.id } });
    const retry = await issued({ kind: 'PARSONS', retryOf: id });
    await act(retry, { action: 'open' });
    vi.setSystemTime(Date.now() + 14 * HOUR);
    const res = (await (await answer(retry, { order: await right(retry) })).json()) as AnswerResult;
    expect(res).toMatchObject({ correct: true, xp: 2 });
  });

  it('is issued once under two quick taps', async () => {
    await learner();
    const id = await missed();
    const [a, b] = await Promise.all([
      issue({ kind: 'PARSONS', retryOf: id }),
      issue({ kind: 'PARSONS', retryOf: id }),
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
    // Both taps got the one retry.
    expect((await a.json()).promptId).toBe((await b.json()).promptId);
    expect(await prisma.playPrompt.count({ where: { answer: { path: ['retryOf'], equals: id } } })).toBe(1);
  });

  it('hands back the same retry while it is unanswered, so a lost id can be found, and refuses after', async () => {
    await learner();
    const id = await missed();
    const first = await issued({ kind: 'PARSONS', retryOf: id });
    expect(await issued({ kind: 'PARSONS', retryOf: id })).toBe(first);
    await act(first, { action: 'open' });
    await answer(first, { order: [] });
    expect((await issue({ kind: 'PARSONS', retryOf: id })).status).toBe(409);
  });

  it('only fits a Parsons card', async () => {
    await learner();
    expect((await issue({ kind: 'PREDICT', retryOf: 'x' })).status).toBe(400);
  });
});

describe('the first win', () => {
  it('is a round of 3 before onboarding, whatever the nodes, and a 409 after', async () => {
    const user = await createUser();
    signInAs(user);
    const id = await issued({ kind: 'SWIPE_SORT', firstWin: true });
    const p = await stored(id);
    expect((p.payload as { lines: unknown[] }).lines).toHaveLength(3);
    await act(id, { action: 'open' });
    const res = (await (await answer(id, await swipeAnswer(id))).json()) as AnswerResult;
    expect(res).toMatchObject({ correct: true, xp: 3 });

    await prisma.userProfile.update({ where: { userId: user.id }, data: { onboardingCompleted: true } });
    expect((await issue({ kind: 'SWIPE_SORT', firstWin: true })).status).toBe(409);
    expect((await issue({ kind: 'PREDICT', firstWin: true })).status).toBe(400);
  });

  it('hands back the same round while it is unanswered, and a 409 once it was played', async () => {
    signInAs(await createUser());
    const id = await issued({ kind: 'SWIPE_SORT', firstWin: true });
    expect(await issued({ kind: 'SWIPE_SORT', firstWin: true })).toBe(id);
    await act(id, { action: 'open' });
    await answer(id, await swipeAnswer(id));
    expect((await issue({ kind: 'SWIPE_SORT', firstWin: true })).status).toBe(409);
    expect(await prisma.playPrompt.count({ where: { kind: 'SWIPE_SORT' } })).toBe(1);
  });
});

describe('the Daily One-Shot', () => {
  const item = (dto: OneShotDTO) => PREDICT_ITEMS.find((i) => i.variants.some((v) => v.code === dto.code))!;
  const outputOf = (dto: OneShotDTO) => item(dto).variants.find((v) => v.code === dto.code)!.output;

  it('answers 409 to a guess for another puzzle number, and counts nothing', async () => {
    await learner();
    const { number } = (await readOne()) as OneShotDTO;
    expect((await guess('x', number - 1)).status).toBe(409);
    expect((await guess('x', number + 1)).status).toBe(409);
    expect((await guess('x', 0)).status).toBe(400);
    expect(await prisma.dailyPuzzleAttempt.count()).toBe(0);
  });

  it('needs a session and a sane guess', async () => {
    signOut();
    expect((await getOneShot(getRequest('/api/play/oneshot'), NO_PARAMS)).status).toBe(401);
    expect((await guess('x')).status).toBe(401);
    await learner();
    expect((await guess('')).status).toBe(400);
    expect((await guess('   ')).status).toBe(400);
    expect((await guess('x'.repeat(81))).status).toBe(400);
    expect((await guess(5)).status).toBe(400);
  });

  it('reads without writing an attempt, and today reports it', async () => {
    await learner();
    const dto = (await readOne()) as OneShotDTO;
    expect(dto).toMatchObject({ number: expect.any(Number), tries: 0, maxTries: 4, state: 'new', hints: [], guesses: [] });
    expect(dto).not.toHaveProperty('output');
    expect(await prisma.dailyPuzzleAttempt.count()).toBe(0);
    expect((await today()).oneShot).toEqual({ number: dto.number, state: 'new', tries: 0 });
    await guess('definitely wrong');
    expect((await today()).oneShot).toEqual({ number: dto.number, state: 'playing', tries: 1 });
  });

  /** Learners with the same puzzle and, found by trying more, two different variants. */
  async function learnersWithTwoVariants() {
    const seen: { user: Awaited<ReturnType<typeof createUser>>; dto: OneShotDTO }[] = [];
    for (let n = 0; n < 40; n++) {
      const user = await createUser();
      signInAs(user);
      seen.push({ user, dto: (await readOne()) as OneShotDTO });
      if (n > 0 && new Set(seen.map((s) => outputOf(s.dto))).size > 1) break;
    }
    return seen;
  }

  it('makes one puzzle under concurrency, the same number for all, and a variant per learner', async () => {
    const users = await Promise.all(Array.from({ length: 6 }, () => createUser()));
    const reads = await Promise.all(
      users.map(async (u) => {
        signInAs(u);
        return (await readOne()) as OneShotDTO;
      })
    );
    expect(await prisma.dailyPuzzle.count()).toBe(1);
    expect(new Set(reads.map((r) => r.number)).size).toBe(1);
    expect(new Set(reads.map((r) => item(r).key)).size).toBe(1);

    const seen = await learnersWithTwoVariants();
    expect(new Set(seen.map((s) => outputOf(s.dto))).size).toBeGreaterThan(1);
    // A learner sees the same variant every time.
    signInAs(seen[0].user);
    expect(((await readOne()) as OneShotDTO).code).toBe(seen[0].dto.code);
  });

  it('fails a forwarded answer', async () => {
    const seen = await learnersWithTwoVariants();
    const a = seen[0];
    const b = seen.find((s) => outputOf(s.dto) !== outputOf(a.dto))!;
    signInAs(b.user);
    const res = (await (await guess(outputOf(a.dto))).json()) as OneShotDTO;
    expect(res.state).toBe('playing');
    expect(res.guesses[0].correct).toBe(false);
  });

  it('gives four tries, one hint per miss, and leaks nothing before the end', async () => {
    await learner();
    const start = (await readOne()) as OneShotDTO;
    const wrong = outputOf(start) + 'x';
    for (let n = 1; n <= 3; n++) {
      const res = (await (await guess(wrong)).json()) as OneShotDTO;
      expect(res).toMatchObject({ state: 'playing', tries: n });
      expect(res.hints).toEqual(item(start).hints.slice(0, n));
      for (const key of ['output', 'explanation', 'share']) expect(res).not.toHaveProperty(key);
      expect(((await readOne()) as OneShotDTO).hints).toHaveLength(n);
    }
    const last = (await (await guess(wrong)).json()) as OneShotDTO;
    expect(last).toMatchObject({ state: 'failed', tries: 4, xp: 0 });
    expect(last.output).toBe(outputOf(start));
    expect(last.share).toBe(`North #${start.number} X/4\n\u{1F7E5}\u{1F7E5}\u{1F7E5}\u{1F7E5}`);
    expect((await guess(wrong)).status).toBe(409);
    expect(await prisma.activityLog.count({ where: { action: 'play.oneshot' } })).toBe(1);
  });

  it('pays 5 once for a solve, in any number of tries, and then answers 409', async () => {
    const { user } = await learner();
    const start = (await readOne()) as OneShotDTO;
    await guess('wrong');
    await guess('wrong again');
    const res = (await (await guess(`  "${outputOf(start).toUpperCase()}"  `)).json()) as OneShotDTO;
    expect(res).toMatchObject({ state: 'solved', tries: 3, xp: 5, explanation: item(start).explanation });
    expect(res.share).toBe(`North #${start.number} 3/4\n\u{1F7E5}\u{1F7E5}\u{1F7E9}`);
    expect((await guess(outputOf(start))).status).toBe(409);
    const logs = await prisma.activityLog.findMany({ where: { userId: user.id, action: 'play.oneshot' } });
    expect(logs.map((l) => l.xpEarned)).toEqual([5]);
    expect(((await readOne()) as OneShotDTO).state).toBe('solved');
    expect((await today()).oneShot).toMatchObject({ state: 'solved', tries: 3 });
  });

  it('writes the attempt on the puzzle of the day the guess was made', async () => {
    await learner();
    vi.setSystemTime(playDayStart(new Date()).getTime() + DAY - 1_000);
    const before = (await readOne()) as OneShotDTO;
    await guess('first');
    vi.setSystemTime(Date.now() + 2_000);
    const after = (await readOne()) as OneShotDTO;
    expect(after.number).toBe(before.number + 1);
    expect(after.state).toBe('new');
    const rows = await prisma.dailyPuzzleAttempt.findMany({ include: { puzzle: true } });
    expect(rows).toHaveLength(1);
    expect(rows[0].puzzle.number).toBe(before.number);
  });

  it('keeps two tabs honest: two guesses use two tries, and two solves pay once', async () => {
    await learner();
    const start = (await readOne()) as OneShotDTO;
    await Promise.all([guess('a1'), guess('a2')]);
    expect(((await readOne()) as OneShotDTO).tries).toBe(2);
    const [x, y] = await Promise.all([guess(outputOf(start)), guess(outputOf(start))]);
    expect([x.status, y.status].sort()).toEqual([200, 409]);
    expect(await prisma.activityLog.count({ where: { action: 'play.oneshot', xpEarned: 5 } })).toBe(1);
  });
});
