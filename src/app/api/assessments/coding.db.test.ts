import type { AssessmentSectionKind } from '@prisma/client';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { reviewSection } from '@/lib/assessments/grading';
import { scoreReasoning } from '@/lib/assessments/rubric';
import { grader } from '@/lib/grader';
import { RunnerError, type CodingChallenge, type GraderResult } from '@/lib/grader/types';
import type { AssessmentSummary, AttemptDTO, OpenedSection } from '@/lib/assessments/types';
import { GET as getSummary, POST as postStart } from './route';
import { POST as postSection } from './attempts/[id]/sections/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

vi.mock('@/lib/assessments/rubric', () => ({ scoreReasoning: vi.fn() }));

// The runner is a separate service; these tests cover what the engine does with its verdicts.
vi.mock('@/lib/grader', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/grader')>();
  return { ...actual, grader: { grade: vi.fn() } };
});

const CHALLENGE = vi.hoisted<CodingChallenge>(() => ({
  id: 'test-challenge',
  title: 'Test challenge',
  prompt: 'Print the answer.',
  skill: 'js-modern',
  starters: { python: 'def solve(): pass' },
  tests: [
    { name: 'sample one', stdin: '1', expected: '1', sample: true },
    { name: 'sample two', stdin: '2', expected: '2', sample: true },
    { name: 'hidden one', stdin: 'HIDDEN-IN-1', expected: 'HIDDEN-OUT-1' },
    { name: 'hidden two', stdin: 'HIDDEN-IN-2', expected: 'HIDDEN-OUT-2' },
  ],
}));

// One challenge in the bank, offered in Python only.
vi.mock('@/lib/grader/testbank', () => ({
  CHALLENGES: [CHALLENGE],
  findChallenge: (id: string) => (id === CHALLENGE.id ? CHALLENGE : undefined),
}));

const grade = vi.mocked(grader.grade);

/** A verdict for whichever tests were sent: `GOOD` in the source passes all, `HALF` the first two. */
function stubGrade(
  source: string,
  _language: string,
  challenge: CodingChallenge
): Promise<GraderResult> {
  const results = challenge.tests.map((t, i) => {
    const pass = source.includes('GOOD') || (source.includes('HALF') && i < 2);
    return {
      name: t.name,
      pass,
      sample: Boolean(t.sample),
      ...(pass ? {} : { failure: 'wrong-answer' as const }),
      ...(t.sample
        ? { detail: { stdin: t.stdin, expected: t.expected, received: 'x', stderr: '' } }
        : {}),
    };
  });
  const passedCount = results.filter((r) => r.pass).length;
  return Promise.resolve({
    passed: passedCount === results.length,
    passedCount,
    total: results.length,
    score: passedCount,
    maxScore: results.length,
    results,
  });
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const start = (skill: string) => postStart(jsonRequest('/api/assessments', { skill }), NO_PARAMS);
const section = (id: string, body: unknown) =>
  postSection(jsonRequest(`/api/assessments/attempts/${id}/sections`, body), ctx(id));
const code = (action: 'run' | 'submit', source: string, language = 'python') => ({
  kind: 'CODING',
  action,
  language,
  source,
});

/** A skill whose test has the four-section shape: 15 / 15 / 30 / 40. */
async function seed(options: { slug?: string; coding?: boolean } = {}) {
  // The test bank keys challenges by slugs of the primary skill tree.
  const { first } = await createSkillTree({ slug: PRIMARY_TREE_SLUG });
  await prisma.skillNode.update({
    where: { id: first.id },
    data: { slug: options.slug ?? 'js-modern' },
  });
  const make = (kind: 'QUIZ' | 'RAPID_FIRE' | 'REASONING', n: number) =>
    Array.from({ length: n }, (_, i) => ({
      key: `${first.id}-${kind}-${i}`,
      skillId: first.id,
      kind,
      prompt: `${kind} ${i}`,
      options: kind === 'REASONING' ? [] : ['a', 'b', 'c'],
      answerIndex: kind === 'REASONING' ? null : 1,
      rubric: kind === 'REASONING' ? ['r'] : [],
    }));
  await prisma.question.createMany({
    data: [...make('QUIZ', 4), ...make('RAPID_FIRE', 4), ...make('REASONING', 1)],
  });
  const assessmentId = `skill:${first.id}`;
  await prisma.assessment.create({
    data: {
      id: assessmentId,
      type: 'SKILL',
      title: 'T',
      description: 'T',
      skillId: first.id,
      difficulty: 'BEGINNER',
      points: 100,
    },
  });
  const rows: {
    kind: AssessmentSectionKind;
    weight: number;
    questionCount: number;
    timeLimitSec?: number;
  }[] = [
    { kind: 'QUIZ', weight: 15, questionCount: 4 },
    { kind: 'RAPID_FIRE', weight: 15, questionCount: 4, timeLimitSec: 60 },
    { kind: 'REASONING', weight: 30, questionCount: 1 },
    ...(options.coding === false
      ? []
      : [{ kind: 'CODING' as const, weight: 40, questionCount: 1 }]),
  ];
  await prisma.assessmentSection.createMany({
    data: rows.map((r, sortOrder) => ({ ...r, sortOrder, assessmentId })),
  });
  return first;
}

async function begin(skillId: string) {
  const { attempt } = (await (await start(skillId)).json()) as { attempt: AttemptDTO };
  return attempt;
}

const codingRow = (attemptId: string) =>
  prisma.attemptSection.findFirstOrThrow({ where: { attemptId, kind: 'CODING' } });

async function openCoding(attemptId: string) {
  return section(attemptId, { kind: 'CODING', action: 'open' });
}

/** Sit the three question sections perfectly; the reasoning waits on review. */
async function sitQuestions(attemptId: string) {
  const right = [1, 1, 1, 1];
  for (const kind of ['QUIZ', 'RAPID_FIRE'] as const) {
    await section(attemptId, { kind, action: 'open' });
    await section(attemptId, { kind, action: 'submit', answers: right });
  }
  await section(attemptId, { kind: 'REASONING', action: 'open' });
  await section(attemptId, { kind: 'REASONING', action: 'submit', answers: 'x'.repeat(250) });
}

async function review(attemptId: string) {
  const row = await prisma.attemptSection.findFirstOrThrow({
    where: { attemptId, kind: 'REASONING' },
  });
  const reviewer = await createUser('TEACHER');
  await reviewSection(reviewer.id, row.id, { scorePercent: 100, feedback: 'Reviewed' });
}

describe('assessment coding section', () => {
  beforeEach(() => {
    vi.mocked(scoreReasoning).mockReset();
    grade.mockReset();
    grade.mockImplementation(stubGrade);
    process.env.PISTON_URL = 'http://runner.test';
  });
  afterEach(() => {
    delete process.env.PISTON_URL;
  });

  it('deals the section with the challenge id when the runner is on and the skill has a challenge', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    expect(attempt.sections.map((s) => s.kind)).toEqual([
      'QUIZ',
      'RAPID_FIRE',
      'REASONING',
      'CODING',
    ]);
    const row = await codingRow(attempt.id);
    expect(row.questionIds).toEqual([CHALLENGE.id]);
    expect(row.maxScore).toBe(4);
  });

  it('leaves the section out when the runner is off or the skill has no challenge', async () => {
    const a = await seed();
    signInAs(await createUser());
    delete process.env.PISTON_URL;
    const off = await begin(a.id);
    expect(off.sections.map((s) => s.kind)).toEqual(['QUIZ', 'RAPID_FIRE', 'REASONING']);
    expect(
      await prisma.attemptSection.count({ where: { attemptId: off.id, kind: 'CODING' } })
    ).toBe(0);

    process.env.PISTON_URL = 'http://runner.test';
    await prisma.skillNode.update({ where: { id: a.id }, data: { slug: 'no-challenge-here' } });
    const none = await begin(a.id);
    // The running attempt is resumed, so ask a second learner.
    signInAs(await createUser());
    const fresh = await begin(a.id);
    expect(none.id).not.toBe(fresh.id);
    expect(fresh.sections.map((s) => s.kind)).toEqual(['QUIZ', 'RAPID_FIRE', 'REASONING']);
  });

  it('lists the coding section in the summary only while it can be sat', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const summary = async () =>
      (
        (await (
          await getSummary(getRequest(`/api/assessments?skill=${skill.id}`), NO_PARAMS)
        ).json()) as {
          summary: AssessmentSummary;
        }
      ).summary.sections.map((s) => s.kind);
    expect(await summary()).toContain('CODING');
    delete process.env.PISTON_URL;
    expect(await summary()).not.toContain('CODING');
  });

  it('opens with the safe challenge and never a hidden test', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    const res = await openCoding(attempt.id);
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toMatch(/HIDDEN|hidden one|hidden two/);
    const { section: opened } = JSON.parse(text) as { section: OpenedSection };
    expect(opened.questions).toEqual([]);
    expect(opened.timeLimitSec).toBeNull();
    expect(opened.startedAt).toBeTruthy();
    expect(opened.now).toBeTruthy();
    expect(opened.challenge).toMatchObject({
      id: CHALLENGE.id,
      title: CHALLENGE.title,
      hiddenTestCount: 2,
      sampleTests: [
        { name: 'sample one', stdin: '1', expected: '1' },
        { name: 'sample two', stdin: '2', expected: '2' },
      ],
    });
  });

  it('runs against the sample tests only and stores nothing', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    expect((await section(attempt.id, code('run', 'GOOD'))).status).toBe(409);
    await openCoding(attempt.id);
    const before = await codingRow(attempt.id);

    const res = await section(attempt.id, code('run', 'GOOD'));
    expect(res.status).toBe(200);
    const { run } = (await res.json()) as { run: { passedCount: number; total: number } };
    expect(run).toMatchObject({ passedCount: 2, total: 2 });
    expect(grade.mock.calls[0][2].tests.every((t) => t.sample)).toBe(true);

    expect(await codingRow(attempt.id)).toEqual(before);
    expect(await prisma.codeSubmission.count()).toBe(0);
    // Still open: a submit works afterwards.
    expect((await section(attempt.id, code('submit', 'GOOD'))).status).toBe(200);
  });

  it('stores the answer, score and code submission on a full pass', async () => {
    const skill = await seed();
    const user = await createUser();
    signInAs(user);
    const attempt = await begin(skill.id);
    await openCoding(attempt.id);

    const res = await section(attempt.id, code('submit', 'GOOD answer'));
    expect(res.status).toBe(200);
    const { attempt: dto } = (await res.json()) as { attempt: AttemptDTO };
    const coding = dto.sections.find((s) => s.kind === ('CODING' as string));
    expect(coding?.submitted).toBe(true);
    expect(coding?.coding?.passedCount).toBe(4);
    expect(coding?.coding?.source).toBeUndefined();
    expect(JSON.stringify(dto)).not.toMatch(/HIDDEN/);
    const hidden = coding?.coding?.results?.filter((r) => !r.sample) ?? [];
    expect(hidden).toHaveLength(2);
    expect(hidden.every((r) => r.detail === undefined)).toBe(true);

    const row = await codingRow(attempt.id);
    expect(row).toMatchObject({ score: 4, maxScore: 4 });
    expect(row.answers).toMatchObject({ language: 'python', source: 'GOOD answer' });
    const saved = await prisma.codeSubmission.findMany();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      userId: user.id,
      challengeId: CHALLENGE.id,
      source: 'GOOD answer',
      language: 'python',
      passed: true,
      passedCount: 4,
      total: 4,
    });
    // A skill test never keeps a time: the ghost belongs to the practice screen.
    expect(saved[0].elapsedMs).toBeNull();
  });

  it('scores a partial pass by tests passed and records it as a failed submission', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    await openCoding(attempt.id);
    await section(attempt.id, code('submit', 'HALF answer'));
    expect((await codingRow(attempt.id)).score).toBe(2);
    const [saved] = await prisma.codeSubmission.findMany();
    expect(saved).toMatchObject({ passed: false, passedCount: 2, total: 4, similarity: null });
  });

  it('refuses a second submit and an early submit', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    expect((await section(attempt.id, code('submit', 'GOOD'))).status).toBe(409);
    await openCoding(attempt.id);
    expect((await section(attempt.id, code('submit', 'GOOD'))).status).toBe(200);
    expect((await section(attempt.id, code('submit', 'GOOD'))).status).toBe(409);
    expect((await section(attempt.id, code('run', 'GOOD'))).status).toBe(409);
    expect(await prisma.codeSubmission.count()).toBe(1);
  });

  it('rejects a language the challenge has no starter for and oversized or malformed bodies', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    await openCoding(attempt.id);
    for (const action of ['run', 'submit'] as const) {
      expect((await section(attempt.id, code(action, 'GOOD', 'java'))).status).toBe(400);
      expect((await section(attempt.id, code(action, 'GOOD', 'cobol'))).status).toBe(400);
    }
    expect((await section(attempt.id, code('run', 'x'.repeat(20_001)))).status).toBe(400);
    expect((await section(attempt.id, { kind: 'CODING', action: 'run' })).status).toBe(400);
    expect(
      (await section(attempt.id, { kind: 'CODING', action: 'open', source: 'x' })).status
    ).toBe(400);
    expect((await section(attempt.id, { kind: 'QUIZ', action: 'run' })).status).toBe(400);
    expect(grade).not.toHaveBeenCalled();
    expect((await codingRow(attempt.id)).submittedAt).toBeNull();
  });

  it('answers 503 and writes nothing when the runner fails, then lets the learner retry', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    await openCoding(attempt.id);
    const before = await codingRow(attempt.id);

    grade.mockRejectedValue(new RunnerError('down'));
    expect((await section(attempt.id, code('run', 'GOOD'))).status).toBe(503);
    expect((await section(attempt.id, code('submit', 'GOOD'))).status).toBe(503);
    expect(await codingRow(attempt.id)).toEqual(before);
    expect(await prisma.codeSubmission.count()).toBe(0);

    grade.mockImplementation(stubGrade);
    expect((await section(attempt.id, code('submit', 'GOOD'))).status).toBe(200);
  });

  it('answers 503 when the runner was switched off after the attempt started', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    await openCoding(attempt.id);
    delete process.env.PISTON_URL;
    expect((await section(attempt.id, code('run', 'GOOD'))).status).toBe(503);
    expect((await section(attempt.id, code('submit', 'GOOD'))).status).toBe(503);
    expect(grade).not.toHaveBeenCalled();
    expect((await codingRow(attempt.id)).submittedAt).toBeNull();
  });

  it('keeps every other learner out of the section', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    await openCoding(attempt.id);

    signInAs(await createUser());
    expect((await openCoding(attempt.id)).status).toBe(404);
    expect((await section(attempt.id, code('run', 'GOOD'))).status).toBe(404);
    expect((await section(attempt.id, code('submit', 'GOOD'))).status).toBe(404);
    expect(grade).not.toHaveBeenCalled();
    expect((await codingRow(attempt.id)).submittedAt).toBeNull();
  });

  it('rate limits runs', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    await openCoding(attempt.id);
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++)
      statuses.push((await section(attempt.id, code('run', 'GOOD'))).status);
    expect(statuses.slice(0, 20).every((s) => s === 200)).toBe(true);
    expect(statuses[20]).toBe(429);
  });

  it('stores score and total from one run and caps the result when the bank changed', async () => {
    const skill = await seed();
    const user = await createUser();
    signInAs(user);
    const attempt = await begin(skill.id);
    await sitQuestions(attempt.id);
    await openCoding(attempt.id);
    // Dealt with maxScore 4; the runner now reports 2 of 2.
    grade.mockResolvedValue({
      ...(await stubGrade('GOOD', 'python', CHALLENGE)),
      passedCount: 2,
      total: 2,
    });
    await section(attempt.id, code('submit', 'GOOD'));
    expect(await codingRow(attempt.id)).toMatchObject({ score: 2, maxScore: 2 });
    await review(attempt.id);
    const done = await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(done.scorePercent).toBe(100);
    expect(done.xpAwarded).toBeLessThanOrEqual(150);
  });

  it('keeps a score above its total from overpaying', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    await sitQuestions(attempt.id);
    await openCoding(attempt.id);
    await section(attempt.id, code('submit', 'HALF'));
    // Corrupt the row the way a disagreeing score and total would.
    await prisma.attemptSection.updateMany({
      where: { attemptId: attempt.id, kind: 'CODING' },
      data: { score: 40, maxScore: 4 },
    });
    await review(attempt.id);
    const done = await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(done.scorePercent).toBeLessThanOrEqual(100);
    expect(done.xpAwarded).toBeLessThanOrEqual(150);
  });

  it('rate limits submits', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    await openCoding(attempt.id);
    grade.mockRejectedValue(new RunnerError('down'));
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++)
      statuses.push((await section(attempt.id, code('submit', 'GOOD'))).status);
    expect(statuses).toEqual([503, 503, 503, 503, 503, 429]);
  });

  it('weights four sections into the score and pays XP for it', async () => {
    const skill = await seed();
    const user = await createUser();
    signInAs(user);
    const attempt = await begin(skill.id);
    await sitQuestions(attempt.id);
    await openCoding(attempt.id);
    await section(attempt.id, code('submit', 'HALF answer')); // 2 of 4 tests
    await review(attempt.id);

    // 15 + 15 + 30 + 40 * 2/4 = 80 of 100; the node is worth 150 XP.
    const done = await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(done).toMatchObject({
      status: 'GRADED',
      scorePercent: 80,
      passed: true,
      xpAwarded: 120,
    });
    expect((await prisma.userProfile.findUnique({ where: { userId: user.id } }))?.xp).toBe(120);
  });

  it('grades a three-section attempt from a four-row test when the runner is off', async () => {
    const skill = await seed();
    const user = await createUser();
    signInAs(user);
    delete process.env.PISTON_URL;
    const attempt = await begin(skill.id);
    await sitQuestions(attempt.id);
    await review(attempt.id);
    const done = await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
    expect(done).toMatchObject({
      status: 'GRADED',
      scorePercent: 100,
      passed: true,
      xpAwarded: 150,
    });
  });

  it('shows the learner their own source after grading and no hidden data', async () => {
    const skill = await seed();
    signInAs(await createUser());
    const attempt = await begin(skill.id);
    await sitQuestions(attempt.id);
    await openCoding(attempt.id);
    await section(attempt.id, code('submit', 'GOOD answer'));
    await review(attempt.id);

    const { GET } = await import('./attempts/[id]/route');
    const res = await GET(getRequest(`/api/assessments/attempts/${attempt.id}`), ctx(attempt.id));
    const text = await res.text();
    expect(text).not.toMatch(/HIDDEN/);
    const { attempt: dto } = JSON.parse(text) as { attempt: AttemptDTO };
    const coding = dto.sections.find((s) => s.kind === ('CODING' as string));
    expect(coding?.coding).toMatchObject({
      language: 'python',
      source: 'GOOD answer',
      passedCount: 4,
    });
    expect(coding?.score).toBe(4);
  });
});
