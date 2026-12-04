import { afterEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { closeExpired } from '@/lib/assessments/clock';
import { lockUser } from '@/lib/progress/service';
import type { AttemptDTO, MockList, OpenedSection } from '@/lib/assessments/types';
import type { CodingChallenge } from '@/lib/grader/types';
import { GET as getMocks, POST as postMocks } from './route';
import { GET as getSummary, POST as postSkillStart } from '../assessments/route';
import { GET as getAttempt } from '../assessments/attempts/[id]/route';
import { POST as postSection } from '../assessments/attempts/[id]/sections/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const CHALLENGE = vi.hoisted<CodingChallenge>(() => ({
  id: 'mock-challenge',
  title: 'Mock challenge',
  prompt: 'Print it.',
  skill: 'js-modern',
  starters: { python: 'pass' },
  tests: [{ name: 'one', stdin: '1', expected: '1', sample: true }],
}));
vi.mock('@/lib/grader/testbank', () => ({
  CHALLENGES: [CHALLENGE],
  findChallenge: (id: string) => (id === CHALLENGE.id ? CHALLENGE : undefined),
}));

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const start = (body: unknown) => postMocks(jsonRequest('/api/mocks', body), NO_PARAMS);
const startOk = async (body: unknown) =>
  ((await (await start(body)).json()) as { attempt: AttemptDTO }).attempt;
const list = async (tree: string) =>
  (await (await getMocks(getRequest(`/api/mocks?tree=${tree}`), NO_PARAMS)).json()) as MockList;
const section = (id: string, body: unknown) =>
  postSection(jsonRequest(`/api/assessments/attempts/${id}/sections`, body), ctx(id));
const read = async (id: string) =>
  (
    (await (await getAttempt(getRequest(`/api/assessments/attempts/${id}`), ctx(id))).json()) as {
      attempt: AttemptDTO;
    }
  ).attempt;
/** Move the deadline `ms` into the past (the grace is 10 s). */
const expire = (id: string, ms = 60_000) =>
  prisma.assessmentAttempt.update({
    where: { id },
    data: { deadlineAt: new Date(Date.now() - ms) },
  });
const dealt = (id: string) =>
  prisma.attemptSection.findFirstOrThrow({ where: { attemptId: id, kind: 'QUIZ' } });

/** Questions whose right answer is option 1: practice ones, or the proving bank. */
let batch = 0;
async function questions(skillId: string, n: number, practice = true) {
  batch += 1;
  await prisma.question.createMany({
    data: Array.from({ length: n }, (_, i) => ({
      key: `${skillId}-${practice ? 'p' : 'b'}-${batch}-${i}`,
      skillId,
      kind: 'QUIZ' as const,
      prompt: `${practice ? 'PRACTICE' : 'BANK'} ${i}`,
      options: ['a', 'b', 'c'],
      answerIndex: 1,
      explanation: 'SECRET-EXPLANATION',
      practice,
    })),
  });
}

async function seed(options: { subject?: boolean; slug?: string; published?: boolean } = {}) {
  const made = await createSkillTree({ slug: options.slug, published: options.published });
  if (options.subject)
    await prisma.skillTree.update({ where: { id: made.tree.id }, data: { kind: 'SUBJECT' } });
  await questions(made.first.id, 8);
  await questions(made.first.id, 20, false);
  const user = await createUser();
  signInAs(user);
  return { ...made, user };
}

const allRight = (n: number) => Array.from({ length: n }, () => 1);

afterEach(() => {
  delete process.env.PISTON_URL;
});

describe('mock assessments', () => {
  it('refuse an anonymous caller and a body that is not exactly one target', async () => {
    const { first } = await seed();
    expect((await start({})).status).toBe(400);
    expect((await start({ skillId: first.id, treeSlug: 'x' })).status).toBe(400);
    // The client cannot set its own clock.
    expect((await start({ skillId: first.id, deadlineAt: '2099-01-01' })).status).toBe(400);
    signOut();
    expect((await start({ skillId: first.id })).status).toBe(401);
    expect((await getMocks(getRequest('/api/mocks'), NO_PARAMS)).status).toBe(401);
  });

  it('start on the server clock, deal practice questions only, and resume until the deadline', async () => {
    const { first } = await seed();
    const before = Date.now();
    const attempt = await startOk({ skillId: first.id });
    expect(attempt.type).toBe('MOCK');
    expect(Date.parse(attempt.deadlineAt!) - before).toBeGreaterThanOrEqual(30 * 60_000 - 1000);
    expect(Date.parse(attempt.deadlineAt!) - before).toBeLessThan(30 * 60_000 + 5000);
    expect(attempt.now).toBeTruthy();
    // 8 practice questions exist: fewer than 12, at least 5, so all 8 are dealt; no CODING without the runner.
    expect(attempt.sections.map((s) => [s.kind, s.questionCount])).toEqual([['QUIZ', 8]]);
    const ids = (await dealt(attempt.id)).questionIds;
    expect(await prisma.question.count({ where: { id: { in: ids }, practice: true } })).toBe(8);

    expect((await startOk({ skillId: first.id })).id).toBe(attempt.id);
    await expire(attempt.id);
    const next = await startOk({ skillId: first.id });
    expect(next.id).not.toBe(attempt.id);
    expect(
      (await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id: attempt.id } })).status
    ).toBe('GRADED');
  });

  it('refuse a locked node, an unreadable tree, a skill tree as a subject, and too few questions', async () => {
    const { second, tree } = await seed();
    await questions(second.id, 6);
    expect((await start({ skillId: second.id })).status).toBe(409);
    expect((await start({ treeSlug: tree.slug })).status).toBe(404);

    const hidden = await createSkillTree({ published: false });
    await questions(hidden.first.id, 8);
    expect((await start({ skillId: hidden.first.id })).status).toBe(404);
    await prisma.skillTree.update({ where: { id: hidden.tree.id }, data: { kind: 'SUBJECT' } });
    expect((await start({ treeSlug: hidden.tree.slug })).status).toBe(404);
  });

  it('refuse a mock with fewer than five practice questions', async () => {
    const { tree } = await createSkillTree();
    await prisma.skillTree.update({ where: { id: tree.id }, data: { kind: 'SUBJECT' } });
    signInAs(await createUser());
    const first = await prisma.skillNode.findFirstOrThrow({
      where: { treeId: tree.id, slug: 'first' },
    });
    await questions(first.id, 4);
    await questions(first.id, 20, false);
    expect((await start({ skillId: first.id })).status).toBe(409);
    expect((await start({ treeSlug: tree.slug })).status).toBe(409);
  });

  it('spread a subject mock exam across topics, with no unlock gate', async () => {
    const { tree, first, second } = await seed({ subject: true });
    await questions(first.id, 30); // first now has 38 practice questions
    await questions(second.id, 3);
    const attempt = await startOk({ treeSlug: tree.slug });
    expect(attempt.title).toContain('Mock exam');
    const rows = await prisma.question.findMany({
      where: { id: { in: (await dealt(attempt.id)).questionIds } },
      select: { skillId: true, practice: true },
    });
    expect(rows).toHaveLength(30);
    expect(rows.every((r) => r.practice)).toBe(true);
    expect(rows.filter((r) => r.skillId === second.id)).toHaveLength(3);
    expect(Date.parse(attempt.deadlineAt!) - Date.now()).toBeGreaterThan(59 * 60_000);
  });

  it('grade an in-time mock without proving, paying or counting anything, and show answers only after', async () => {
    const { first, user } = await seed();
    const attempt = await startOk({ skillId: first.id });
    const opened = (await (await section(attempt.id, { kind: 'QUIZ', action: 'open' })).json()) as {
      section: OpenedSection;
    };
    expect(opened.section.deadlineAt).toBe(attempt.deadlineAt);
    expect(opened.section.saved).toEqual([]);
    expect(JSON.stringify(await read(attempt.id))).not.toContain('SECRET-EXPLANATION');

    const res = await section(attempt.id, { kind: 'QUIZ', action: 'submit', answers: allRight(8) });
    expect(res.status).toBe(200);
    const graded = await read(attempt.id);
    expect([graded.status, graded.scorePercent, graded.xpAwarded, graded.passed]).toEqual([
      'GRADED',
      100,
      0,
      null,
    ]);
    expect(graded.sections[0].review?.[0]).toMatchObject({
      correct: 1,
      explanation: 'SECRET-EXPLANATION',
    });

    const profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.xp).toBe(0);
    expect(profile.dayStreak).toBe(1); // handed in: a play day, like any practice
    expect(await prisma.userSkillProgress.count({ where: { userId: user.id } })).toBe(0);
    expect(await prisma.assessmentResult.count({ where: { userId: user.id } })).toBe(0);
    const actions = (await prisma.activityLog.findMany({ where: { userId: user.id } })).map(
      (a) => a.action
    );
    expect(actions).toEqual(['play.mock']); // no assessment.* row, so tests sat and passed stay put

    // The skill test's summary does not show the mock.
    const summary = await getSummary(getRequest(`/api/assessments?skill=${first.id}`), NO_PARAMS);
    expect(
      ((await summary.json()) as { summary: { hasTest: boolean; latest: unknown } }).summary
    ).toMatchObject({
      hasTest: false,
      latest: null,
    });
  });

  it('autosave, then close on the saved answers when a submit arrives late', async () => {
    const { first, user } = await seed();
    const attempt = await startOk({ skillId: first.id });
    const save = (answers: unknown) =>
      section(attempt.id, { kind: 'QUIZ', action: 'save', answers });
    expect((await save(allRight(8))).status).toBe(409); // not opened yet
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    expect((await save([1, 1])).status).toBe(400);
    expect(
      (
        await section(attempt.id, {
          kind: 'QUIZ',
          action: 'save',
          answers: allRight(8),
          score: 100,
        })
      ).status
    ).toBe(400);
    expect((await save([1, 1, 1, 1, 0, 0, 0, null])).status).toBe(200);
    expect((await read(attempt.id)).sections[0].saved).toEqual([1, 1, 1, 1, 0, 0, 0, null]);

    await expire(attempt.id, 1000); // one second past the deadline: inside the grace
    expect((await save([1, 1, 1, 1, 1, 1, 0, 0])).status).toBe(200);

    await expire(attempt.id, 20_000);
    const late = await section(attempt.id, {
      kind: 'QUIZ',
      action: 'submit',
      answers: allRight(8),
    });
    expect(late.status).toBe(409);
    const closed = await read(attempt.id);
    expect([closed.status, closed.scorePercent]).toEqual(['GRADED', 75]); // 6 of 8 saved
    expect((await save(allRight(8))).status).toBe(409);
    // A clock that ran out is not a handed-in mock: no play day.
    expect(await prisma.activityLog.count({ where: { userId: user.id } })).toBe(0);
  });

  it('close once under concurrent reads and a submit, and stay closed', async () => {
    const { first, user } = await seed();
    const attempt = await startOk({ skillId: first.id });
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    await section(attempt.id, { kind: 'QUIZ', action: 'save', answers: [1, 1, 0, 0, 0, 0, 0, 0] });
    await expire(attempt.id);
    const [a, b, submit] = await Promise.all([
      read(attempt.id),
      read(attempt.id),
      section(attempt.id, { kind: 'QUIZ', action: 'submit', answers: allRight(8) }),
    ]);
    expect(submit.status).toBe(409);
    expect([a.scorePercent, b.scorePercent]).toEqual([25, 25]);
    const again = await prisma.$transaction(async (tx) => {
      await lockUser(tx, user.id);
      return closeExpired(tx, attempt.id);
    });
    expect(again).toBe(false);
    expect((await read(attempt.id)).scorePercent).toBe(25);
  });

  it('race a submit in one tab against the lazy close in another', async () => {
    const { first } = await seed();
    const attempt = await startOk({ skillId: first.id });
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    await expire(attempt.id, 5000); // inside the grace: the submit counts, the close is not due
    const [submit, view] = await Promise.all([
      section(attempt.id, { kind: 'QUIZ', action: 'submit', answers: allRight(8) }),
      read(attempt.id),
    ]);
    expect(submit.status).toBe(200);
    expect(['IN_PROGRESS', 'GRADED']).toContain(view.status);
    expect((await read(attempt.id)).scorePercent).toBe(100);
  });

  it('still close a mock with a coding section after the runner goes away', async () => {
    process.env.PISTON_URL = 'http://runner.test';
    const { tree, first } = await seed({ slug: PRIMARY_TREE_SLUG });
    await prisma.skillNode.update({ where: { id: first.id }, data: { slug: 'js-modern' } });
    const attempt = await startOk({ skillId: first.id });
    expect(attempt.sections.map((s) => s.kind)).toEqual(['QUIZ', 'CODING']);
    expect((await list(tree.slug)).mocks[0]).toMatchObject({ coding: true, attemptId: attempt.id });
    delete process.env.PISTON_URL;
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    await section(attempt.id, { kind: 'QUIZ', action: 'submit', answers: allRight(8) });
    await expire(attempt.id);
    const closed = await read(attempt.id);
    expect(closed.status).toBe('GRADED');
    expect(closed.sections.find((s) => s.kind === 'CODING')?.score).toBe(0);
    expect(closed.scorePercent).toBe(60);
  });

  it('list the mocks of a tree with best score, resume id and the lock reason', async () => {
    const { tree, first, second } = await seed({ subject: true });
    await questions(second.id, 5);
    const attempt = await startOk({ skillId: first.id });
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    await section(attempt.id, {
      kind: 'QUIZ',
      action: 'submit',
      answers: [1, 1, 1, 1, 0, 0, 0, 0],
    });
    const running = await startOk({ skillId: first.id });
    const out = await list(tree.slug);
    expect(out.tree.kind).toBe('SUBJECT');
    expect(
      out.mocks.map((m) => [
        m.scope,
        m.slug,
        m.questionCount,
        m.minutes,
        m.canStart,
        m.best,
        m.attemptId,
      ])
    ).toEqual([
      ['tree', null, 13, 60, true, null, null],
      ['skill', 'first', 8, 30, true, 50, running.id],
      ['skill', 'second', 5, 30, false, null, null],
    ]);
    expect(out.mocks[2].reason).toBeTruthy();
    expect((await getMocks(getRequest('/api/mocks?tree=nope'), NO_PARAMS)).status).toBe(404);
  });

  it('leave a skill test untimed, unsaveable and shaped as before', async () => {
    const { first } = await seed();
    await prisma.question.createMany({
      data: (['RAPID_FIRE', 'REASONING'] as const).flatMap((kind) =>
        Array.from({ length: 4 }, (_, i) => ({
          key: `${first.id}-${kind}-${i}`,
          skillId: first.id,
          kind,
          prompt: `${kind} ${i}`,
          options: kind === 'REASONING' ? [] : ['a', 'b'],
          answerIndex: kind === 'REASONING' ? null : 1,
        }))
      ),
    });
    const res = await postSkillStart(
      jsonRequest('/api/assessments', { skill: first.id }),
      NO_PARAMS
    );
    const { attempt } = (await res.json()) as { attempt: AttemptDTO };
    expect(Object.keys(attempt).sort()).toEqual([
      'id',
      'passed',
      'scorePercent',
      'sections',
      'startedAt',
      'status',
      'xpAwarded',
    ]);
    expect(
      (await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id: attempt.id } })).deadlineAt
    ).toBeNull();
    const quiz = await prisma.attemptSection.findFirstOrThrow({
      where: { attemptId: attempt.id, kind: 'QUIZ' },
    });
    expect(
      await prisma.question.count({ where: { id: { in: quiz.questionIds }, practice: true } })
    ).toBe(0);
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    expect(
      (await section(attempt.id, { kind: 'QUIZ', action: 'save', answers: [1, 1, 1, 1] })).status
    ).toBe(409);
    expect(Object.keys((await read(attempt.id)).sections[0])).not.toContain('saved');
  });
});
