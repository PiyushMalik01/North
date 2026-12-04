import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { prisma } from '@/lib/prisma';
import { reviewSection } from '@/lib/assessments/grading';
import { scoreReasoning } from '@/lib/assessments/rubric';
import type { AssessmentSummary, AttemptDTO, OpenedSection } from '@/lib/assessments/types';
import { GET as getSummary, POST as postStart } from './route';
import { GET as getAttempt } from './attempts/[id]/route';
import { POST as postSection } from './attempts/[id]/sections/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

vi.mock('@/lib/assessments/rubric', () => ({ scoreReasoning: vi.fn() }));
const ai = vi.mocked(scoreReasoning);
let lastSubmit: Response;

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const TEXT = 'x'.repeat(250);
const SECRETS = ['answerIndex', 'explanation', 'rubric', 'SECRET-EXPLANATION', 'SECRET-RUBRIC'];

const start = (skill: string) => postStart(jsonRequest('/api/assessments', { skill }), NO_PARAMS);
const section = (id: string, body: unknown) =>
  postSection(jsonRequest(`/api/assessments/attempts/${id}/sections`, body), ctx(id));
const fetchAttempt = (id: string) =>
  getAttempt(getRequest(`/api/assessments/attempts/${id}`), ctx(id));

/** Every multiple-choice question's right answer is option 1. */
const answers = (total: number, right: number) =>
  Array.from({ length: total }, (_, i) => (i < right ? 1 : 0));

async function seed(options: { passPercent?: number; quiz?: number } = {}) {
  const { first, second } = await createSkillTree();
  if (options.passPercent) {
    await prisma.skillNode.update({
      where: { id: first.id },
      data: { passPercent: options.passPercent },
    });
  }
  const make = (kind: 'QUIZ' | 'RAPID_FIRE' | 'REASONING', n: number) =>
    Array.from({ length: n }, (_, i) => ({
      key: `${first.id}-${kind}-${i}`,
      skillId: first.id,
      kind,
      prompt: `${kind} ${i}`,
      options: kind === 'REASONING' ? [] : ['a', 'b', 'c'],
      answerIndex: kind === 'REASONING' ? null : 1,
      explanation: kind === 'REASONING' ? null : 'SECRET-EXPLANATION',
      rubric: kind === 'REASONING' ? ['SECRET-RUBRIC'] : [],
    }));
  await prisma.question.createMany({
    data: [...make('QUIZ', options.quiz ?? 6), ...make('RAPID_FIRE', 6), ...make('REASONING', 2)],
  });
  return { first, second };
}

/** Sit a whole attempt; returns its id once the reasoning is waiting on review. */
async function sit(skill: string, quizRight: number, rapidRight: number) {
  const res = await start(skill);
  const { attempt } = (await res.json()) as { attempt: AttemptDTO };
  for (const [kind, right] of [
    ['QUIZ', quizRight],
    ['RAPID_FIRE', rapidRight],
  ] as const) {
    await section(attempt.id, { kind, action: 'open' });
    await section(attempt.id, { kind, action: 'submit', answers: answers(4, right) });
  }
  await section(attempt.id, { kind: 'REASONING', action: 'open' });
  lastSubmit = await section(attempt.id, { kind: 'REASONING', action: 'submit', answers: TEXT });
  return attempt.id;
}

async function review(attemptId: string, scorePercent: number) {
  const row = await prisma.attemptSection.findFirstOrThrow({
    where: { attemptId, kind: 'REASONING' },
  });
  const reviewer = await createUser('TEACHER');
  await reviewSection(reviewer.id, row.id, { scorePercent, feedback: 'Reviewed' });
}

const xpOf = async (userId: string) =>
  (await prisma.userProfile.findUnique({ where: { userId } }))?.xp ?? 0;
const isDone = async (userId: string, skillId: string) =>
  !!(await prisma.userSkillProgress.findUnique({ where: { userId_skillId: { userId, skillId } } }))
    ?.completedAt;

describe('assessment routes', () => {
  beforeEach(() => {
    ai.mockReset().mockResolvedValue(null);
  });

  it('refuse an anonymous caller', async () => {
    const { first } = await seed();
    signOut();
    expect(
      (await getSummary(getRequest(`/api/assessments?skill=${first.id}`), NO_PARAMS)).status
    ).toBe(401);
    expect((await start(first.id)).status).toBe(401);
    expect((await fetchAttempt('x')).status).toBe(401);
    expect((await section('x', { kind: 'QUIZ', action: 'open' })).status).toBe(401);
  });

  it('reject bad input', async () => {
    const { first } = await seed();
    signInAs(await createUser());
    expect((await postStart(jsonRequest('/api/assessments', {}), NO_PARAMS)).status).toBe(400);
    expect((await getSummary(getRequest('/api/assessments'), NO_PARAMS)).status).toBe(400);
    expect((await start('nope')).status).toBe(404);

    const { attempt } = (await (await start(first.id)).json()) as { attempt: AttemptDTO };
    await section(attempt.id, { kind: 'REASONING', action: 'open' });
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    const short = { kind: 'REASONING', action: 'submit', answers: 'x'.repeat(199) };
    expect((await section(attempt.id, short)).status).toBe(400);
    expect((await section(attempt.id, { ...short, answers: ` ${'x'.repeat(4001)} ` })).status).toBe(
      400
    );
    const wrongLength = { kind: 'QUIZ', action: 'submit', answers: [1, 1] };
    expect((await section(attempt.id, wrongLength)).status).toBe(400);
  });

  it('summarise the test and refuse locked or retired skills', async () => {
    const { first, second } = await seed();
    signInAs(await createUser());
    expect((await start(second.id)).status).toBe(409);

    // A bare slug resolves in the primary skill tree.
    await prisma.skillTree.update({ where: { id: first.treeId }, data: { slug: PRIMARY_TREE_SLUG } });
    const before = await getSummary(getRequest(`/api/assessments?skill=${first.slug}`), NO_PARAMS);
    expect(((await before.json()) as { summary: AssessmentSummary }).summary.hasTest).toBe(false);

    const attemptId = await sit(first.id, 4, 4);
    const res = await getSummary(getRequest(`/api/assessments?skill=${first.id}`), NO_PARAMS);
    const { summary } = (await res.json()) as { summary: AssessmentSummary };
    expect(
      summary.sections.map((s) => [s.kind, s.weight, s.questionCount, s.timeLimitSec])
    ).toEqual([
      ['QUIZ', 25, 4, null],
      ['RAPID_FIRE', 25, 4, 60],
      ['REASONING', 50, 1, null],
    ]);
    expect(summary.attempt).toEqual({ id: attemptId, status: 'PENDING_REVIEW' });
    expect(summary.latest).toEqual({ id: attemptId, status: 'PENDING_REVIEW' });
    expect(summary.passPercent).toBe(70);

    await prisma.skillNode.update({ where: { id: first.id }, data: { retiredAt: new Date() } });
    expect((await start(first.id)).status).toBe(409);
  });

  it('give a node too few questions a plain 409 and create nothing', async () => {
    const { first } = await seed({ quiz: 3 });
    signInAs(await createUser());
    expect((await start(first.id)).status).toBe(409);
    expect(await prisma.assessmentAttempt.count()).toBe(0);
  });

  it('hand back the running attempt, but not a stale one', async () => {
    const { first } = await seed();
    signInAs(await createUser());
    const a = (await (await start(first.id)).json()) as { attempt: AttemptDTO };
    const b = (await (await start(first.id)).json()) as { attempt: AttemptDTO };
    expect(b.attempt.id).toBe(a.attempt.id);

    await prisma.assessmentAttempt.update({
      where: { id: a.attempt.id },
      data: { startedAt: new Date(Date.now() - 3 * 60 * 60 * 1000) },
    });
    const c = (await (await start(first.id)).json()) as { attempt: AttemptDTO };
    expect(c.attempt.id).not.toBe(a.attempt.id);
    // The stale one can no longer be opened or handed in.
    const stale = await section(a.attempt.id, { kind: 'QUIZ', action: 'open' });
    expect(stale.status).toBe(409);
  });

  it('leave an expired unfinished attempt out of latest', async () => {
    const { first } = await seed();
    signInAs(await createUser());
    const a = (await (await start(first.id)).json()) as { attempt: AttemptDTO };
    const summaryOf = async () => {
      const res = await getSummary(getRequest(`/api/assessments?skill=${first.id}`), NO_PARAMS);
      return ((await res.json()) as { summary: AssessmentSummary }).summary;
    };
    expect((await summaryOf()).latest?.id).toBe(a.attempt.id);

    await prisma.assessmentAttempt.update({
      where: { id: a.attempt.id },
      data: { startedAt: new Date(Date.now() - 3 * 60 * 60 * 1000) },
    });
    const summary = await summaryOf();
    expect(summary.latest).toBeNull();
    expect(summary.attempt).toBeNull();
  });

  it('never show answers before grading, and show the review after', async () => {
    const { first } = await seed();
    signInAs(await createUser());
    const created = await (await start(first.id)).json();
    const attemptId = (created as { attempt: AttemptDTO }).attempt.id;
    const bodies: string[] = [JSON.stringify(created)];

    for (const kind of ['QUIZ', 'RAPID_FIRE', 'REASONING'] as const) {
      const open = await section(attemptId, { kind, action: 'open' });
      const opened = (await open.json()) as { section: OpenedSection };
      expect(opened.section.questions.length).toBeGreaterThan(0);
      bodies.push(JSON.stringify(opened));
      const reopened = await (await section(attemptId, { kind, action: 'open' })).json();
      // Reopening gives the same section and clock; only the server's own time moves on.
      expect({ ...reopened.section, now: '' }).toEqual({ ...opened.section, now: '' });
    }
    const sub = await section(attemptId, {
      kind: 'QUIZ',
      action: 'submit',
      answers: answers(4, 4),
    });
    bodies.push(
      JSON.stringify(await sub.json()),
      JSON.stringify(await (await fetchAttempt(attemptId)).json())
    );
    for (const body of bodies) for (const secret of SECRETS) expect(body).not.toContain(secret);

    await section(attemptId, { kind: 'RAPID_FIRE', action: 'submit', answers: answers(4, 4) });
    await section(attemptId, { kind: 'REASONING', action: 'submit', answers: TEXT });
    const pending = (await (await fetchAttempt(attemptId)).json()) as { attempt: AttemptDTO };
    expect(pending.attempt.status).toBe('PENDING_REVIEW');
    expect(JSON.stringify(pending)).not.toContain('SECRET');

    await review(attemptId, 100);
    const graded = (await (await fetchAttempt(attemptId)).json()) as { attempt: AttemptDTO };
    expect(graded.attempt.status).toBe('GRADED');
    expect(graded.attempt.sections[0].review).toHaveLength(4);
    expect(graded.attempt.sections[0].review?.[0]).toMatchObject({ chosen: 1, correct: 1 });
    expect(JSON.stringify(graded)).toContain('SECRET-EXPLANATION');
  });

  it('pay full XP and complete the node on a perfect score', async () => {
    const { first } = await seed();
    const user = await createUser();
    signInAs(user);
    const id = await sit(first.id, 4, 4);
    expect(await isDone(user.id, first.id)).toBe(false);
    expect(await xpOf(user.id)).toBe(0);

    await review(id, 100);
    const { attempt } = (await (await fetchAttempt(id)).json()) as { attempt: AttemptDTO };
    expect(attempt).toMatchObject({ scorePercent: 100, passed: true, xpAwarded: first.xp });
    expect(await xpOf(user.id)).toBe(first.xp);
    expect(await isDone(user.id, first.id)).toBe(true);
  });

  it('complete the node at exactly the pass mark', async () => {
    const { first } = await seed({ passPercent: 75 });
    const user = await createUser();
    signInAs(user);
    const id = await sit(first.id, 4, 0);
    await review(id, 100);
    const row = await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id } });
    expect([row.scorePercent, row.passed]).toEqual([75, true]);
    expect(await isDone(user.id, first.id)).toBe(true);
  });

  it('fail a score that only rounding would lift to the pass mark', async () => {
    const { first } = await seed();
    const user = await createUser();
    signInAs(user);
    // 25 + 18.75 + 26 = 69.75 against a pass mark of 70.
    const id = await sit(first.id, 4, 3);
    await review(id, 52);
    const row = await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id } });
    expect([row.scorePercent, row.passed]).toEqual([69, false]);
    expect(await isDone(user.id, first.id)).toBe(false);
  });

  it('keep the best result passed when the pass mark is raised later', async () => {
    const { first } = await seed();
    const user = await createUser();
    signInAs(user);
    await review(await sit(first.id, 4, 4), 50);
    await prisma.skillNode.update({ where: { id: first.id }, data: { passPercent: 90 } });
    await review(await sit(first.id, 4, 4), 60);
    const best = await prisma.assessmentResult.findFirstOrThrow({ where: { userId: user.id } });
    expect([best.score, best.passed]).toEqual([80, true]);
  });

  it('leave the node open and pay nothing on a fail', async () => {
    const { first } = await seed();
    const user = await createUser();
    signInAs(user);
    const id = await sit(first.id, 0, 0);
    await review(id, 40);
    const row = await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id } });
    expect([row.scorePercent, row.passed, row.xpAwarded]).toEqual([20, false, 0]);
    expect(await isDone(user.id, first.id)).toBe(false);
    expect(await xpOf(user.id)).toBe(0);
  });

  it('pay only the improvement on a better attempt and nothing on a worse one', async () => {
    const { first } = await seed();
    const user = await createUser();
    signInAs(user);
    await review(await sit(first.id, 4, 0), 100);
    expect(await xpOf(user.id)).toBe(Math.round(first.xp * 0.75));

    await review(await sit(first.id, 4, 4), 100);
    expect(await xpOf(user.id)).toBe(first.xp);

    await review(await sit(first.id, 4, 0), 100);
    expect(await xpOf(user.id)).toBe(first.xp);
    const result = await prisma.assessmentResult.findFirstOrThrow({ where: { userId: user.id } });
    expect(result.score).toBe(100);
  });

  it('score a late rapid-fire section 0', async () => {
    const { first } = await seed();
    signInAs(await createUser());
    const { attempt } = (await (await start(first.id)).json()) as { attempt: AttemptDTO };
    await section(attempt.id, { kind: 'RAPID_FIRE', action: 'open' });
    await prisma.attemptSection.updateMany({
      where: { attemptId: attempt.id, kind: 'RAPID_FIRE' },
      data: { startedAt: new Date(Date.now() - 80_000) },
    });
    await section(attempt.id, { kind: 'RAPID_FIRE', action: 'submit', answers: answers(4, 4) });
    const row = await prisma.attemptSection.findFirstOrThrow({
      where: { attemptId: attempt.id, kind: 'RAPID_FIRE' },
    });
    expect(row.score).toBe(0);
    expect(row.feedback).toMatch(/time ran out/i);
    expect(row.answers).toEqual(answers(4, 4));
  });

  it('refuse a second submit, an early submit and another learner', async () => {
    const { first } = await seed();
    signInAs(await createUser());
    const { attempt } = (await (await start(first.id)).json()) as { attempt: AttemptDTO };
    const submit = { kind: 'QUIZ', action: 'submit', answers: answers(4, 4) };
    expect((await section(attempt.id, submit)).status).toBe(409);
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    expect((await section(attempt.id, submit)).status).toBe(200);
    expect((await section(attempt.id, submit)).status).toBe(409);

    signInAs(await createUser());
    expect((await fetchAttempt(attempt.id)).status).toBe(404);
    expect((await section(attempt.id, { kind: 'RAPID_FIRE', action: 'open' })).status).toBe(404);
    expect((await section(attempt.id, { ...submit, kind: 'RAPID_FIRE' })).status).toBe(404);
  });

  it('pay once when two reviews race to finish the attempt', async () => {
    const { first } = await seed();
    const user = await createUser();
    signInAs(user);
    const id = await sit(first.id, 4, 4);
    const row = await prisma.attemptSection.findFirstOrThrow({
      where: { attemptId: id, kind: 'REASONING' },
    });
    const reviewer = await createUser('TEACHER');
    const run = () => reviewSection(reviewer.id, row.id, { scorePercent: 100, feedback: 'ok' });
    const settled = await Promise.allSettled([run(), run()]);
    expect(settled.filter((s) => s.status === 'fulfilled')).toHaveLength(1);
    expect(await xpOf(user.id)).toBe(first.xp);
    expect(
      await prisma.activityLog.count({ where: { userId: user.id, action: 'assessment.passed' } })
    ).toBe(1);
  });

  describe('AI first pass on the written answer', () => {
    const verdict = (confidence: number) => ({ scorePercent: 100, confidence, feedback: 'Solid.' });
    const reasoningRow = (attemptId: string) =>
      prisma.attemptSection.findFirstOrThrow({ where: { attemptId, kind: 'REASONING' } });

    it('grades the attempt and completes the node on a confident mark', async () => {
      // 0.7 is the lowest confidence that is trusted without a person.
      ai.mockResolvedValue(verdict(0.7));
      const { first } = await seed();
      const user = await createUser();
      signInAs(user);
      const id = await sit(first.id, 4, 4);
      const { attempt } = (await lastSubmit.json()) as { attempt: AttemptDTO };
      expect(attempt).toMatchObject({ status: 'GRADED', scorePercent: 100, passed: true });
      expect(await reasoningRow(id)).toMatchObject({
        score: 100,
        confidence: 0.7,
        needsReview: false,
        reviewedById: null,
      });
      expect(await isDone(user.id, first.id)).toBe(true);
      expect(await xpOf(user.id)).toBe(first.xp);
    });

    it('keeps a doubtful mark as a note and leaves the attempt pending', async () => {
      ai.mockResolvedValue({ scorePercent: 60, confidence: 0.69, feedback: 'Unsure.' });
      const { first } = await seed();
      signInAs(await createUser());
      const id = await sit(first.id, 4, 4);
      const { attempt } = (await lastSubmit.json()) as { attempt: AttemptDTO };
      expect(attempt.status).toBe('PENDING_REVIEW');
      // The learner must not see the unreviewed suggestion.
      expect(JSON.stringify(attempt)).not.toContain('Suggested score');
      expect(JSON.stringify(attempt)).not.toContain('Unsure.');
      expect(await reasoningRow(id)).toMatchObject({
        score: null,
        confidence: 0.69,
        needsReview: true,
        feedback: 'Suggested score 60/100. Unsure.',
      });
    });

    it('leaves the answer untouched when there is no verdict', async () => {
      const { first } = await seed();
      signInAs(await createUser());
      const id = await sit(first.id, 4, 4);
      expect(await reasoningRow(id)).toMatchObject({
        score: null,
        confidence: null,
        feedback: null,
        needsReview: true,
      });
    });

    it('still accepts the submit when the grader fails', async () => {
      ai.mockRejectedValue(new Error('down'));
      const { first } = await seed();
      signInAs(await createUser());
      const id = await sit(first.id, 4, 4);
      expect(lastSubmit.status).toBe(200);
      expect((await reasoningRow(id)).needsReview).toBe(true);
    });
  });
});
