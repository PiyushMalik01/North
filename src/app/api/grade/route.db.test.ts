import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';
import { fingerprint } from '@/lib/assessments/similarity';
import { grader } from '@/lib/grader';
import { findChallenge } from '@/lib/grader/testbank';
import { RunnerError, type GraderResult } from '@/lib/grader/types';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

vi.mock('@/lib/assessments/similarity', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/assessments/similarity')>();
  return { ...actual, fingerprint: vi.fn(actual.fingerprint) };
});

// The runner is a separate service; these tests cover what the route does with its verdict.
vi.mock('@/lib/grader', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/grader')>();
  return { ...actual, grader: { grade: vi.fn() } };
});

const verdict = (passed: boolean): GraderResult => ({
  passed,
  passedCount: passed ? 5 : 0,
  total: 5,
  score: passed ? 100 : 0,
  maxScore: 100,
  results: [],
});

const post = (body: Record<string, unknown>) =>
  POST(jsonRequest('/api/grade', { challengeId: 'sum-array', language: 'python', ...body }), NO_PARAMS);

const submitSource = (source: string) => post({ source });

const submit = () => submitSource('def sum_array(nums): pass');

/** The skill node the test bank's challenges are linked to. */
async function seedSkillNode() {
  const tree = await prisma.skillTree.create({
    data: {
      slug: 'web-development',
      name: 'Web Development',
      description: 'Test tree',
      category: 'Test',
      branches: { create: { slug: 'core', name: 'Core', description: 'Test branch' } },
    },
    include: { branches: true },
  });
  return prisma.skillNode.create({
    data: {
      slug: 'js-modern',
      name: 'Modern JavaScript',
      description: 'Test node',
      estimatedHours: 2,
      difficulty: 'BEGINNER',
      xp: 150,
      sortOrder: 0,
      treeId: tree.id,
      branchId: tree.branches[0].id,
    },
  });
}

describe('POST /api/grade', () => {
  beforeEach(() => {
    vi.stubEnv('PISTON_URL', 'http://runner.test');
    vi.mocked(grader.grade).mockReset();
    vi.mocked(grader.grade).mockResolvedValue(verdict(true));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('refuses an anonymous caller before anything else', async () => {
    expect((await submit()).status).toBe(401);
    expect(grader.grade).not.toHaveBeenCalled();
  });

  it('runs nothing while no runner is configured', async () => {
    vi.stubEnv('PISTON_URL', '');
    signInAs(await createUser());
    const res = await submit();
    expect(res.status).toBe(503);
    expect(grader.grade).not.toHaveBeenCalled();
  });

  it('refuses a challenge with no skill node before running anything', async () => {
    signInAs(await createUser());
    const res = await submit();
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain('not linked to a skill');
    expect(grader.grade).not.toHaveBeenCalled();
  });

  it.each([{ language: 'cobol' }, { language: undefined }])('answers 400 for the language %j', async (body) => {
    await seedSkillNode();
    signInAs(await createUser());
    expect((await post({ source: 'x', ...body })).status).toBe(400);
    expect(grader.grade).not.toHaveBeenCalled();
  });

  it('answers 400 for a language the challenge has no starter for', async () => {
    const challenge = findChallenge('sum-array')!;
    const original = challenge.starters;
    challenge.starters = { python: original.python };
    try {
      await seedSkillNode();
      signInAs(await createUser());
      expect((await post({ source: 'x', language: 'java' })).status).toBe(400);
      expect(grader.grade).not.toHaveBeenCalled();
    } finally {
      challenge.starters = original;
    }
  });

  it('answers 503 and writes nothing when the runner fails', async () => {
    await seedSkillNode();
    signInAs(await createUser());
    vi.mocked(grader.grade).mockRejectedValue(new RunnerError('connect ECONNREFUSED 10.0.0.9:2000'));
    const res = await submit();
    expect(res.status).toBe(503);
    expect(JSON.stringify(await res.json())).not.toContain('10.0.0.9');
    expect(await prisma.assessmentResult.count()).toBe(0);
    expect(await prisma.activityLog.count()).toBe(0);
    expect(await prisma.codeSubmission.count()).toBe(0);
  });

  it('awards XP once for a pass', async () => {
    await seedSkillNode();
    const user = await createUser();
    signInAs(user);
    const first = await (await submit()).json();
    const second = await (await submit()).json();
    expect(first).toMatchObject({ passed: true, xpAwarded: 120 });
    expect(second.xpAwarded).toBe(0);
    expect(grader.grade).toHaveBeenCalledWith(expect.any(String), 'python', expect.objectContaining({ id: 'sum-array' }));
  });

  describe('elapsedMs', () => {
    const stored = (userId: string) => prisma.codeSubmission.findMany({ where: { userId }, select: { elapsedMs: true } });

    it('stores it when sent and leaves it null when not', async () => {
      await seedSkillNode();
      const user = await createUser();
      signInAs(user);
      expect((await post({ source: 'a', elapsedMs: 252_000 })).status).toBe(200);
      expect((await post({ source: 'b' })).status).toBe(200);
      const rows = (await stored(user.id)).map((r) => r.elapsedMs);
      expect(rows.sort()).toEqual([252_000, null]);
    });

    it.each([-1, 6 * 3_600_000 + 1, 1.5, '5', null])('rejects %s with 400 and runs nothing', async (bad) => {
      await seedSkillNode();
      const user = await createUser();
      signInAs(user);
      expect((await post({ source: 'a', elapsedMs: bad })).status).toBe(400);
      expect(grader.grade).not.toHaveBeenCalled();
      expect(await stored(user.id)).toHaveLength(0);
    });

    it('accepts the bounds and stores nothing when the runner fails', async () => {
      await seedSkillNode();
      const user = await createUser();
      signInAs(user);
      expect((await post({ source: 'a', elapsedMs: 0 })).status).toBe(200);
      expect((await post({ source: 'b', elapsedMs: 6 * 3_600_000 })).status).toBe(200);
      vi.mocked(grader.grade).mockRejectedValueOnce(new RunnerError('down'));
      expect((await post({ source: 'c', elapsedMs: 5 })).status).toBe(503);
      expect(await stored(user.id)).toHaveLength(2);
    });
  });

  describe('similarity signal', () => {
    // Real submissions are the whole starter program with the function filled in.
    const starter = findChallenge('sum-array')!.starters.javascript!;
    const fill = (body: string) => starter.replace('  // return the total of nums', body);
    const reduceSolution = fill('  return nums.reduce((total, n) => total + n, 0);');
    const renamedSolution = fill('  return nums.reduce((acc, v) => acc + v, 0); // same idea');
    const loopSolution = fill(
      ['  let total = 0;', '  for (const n of nums) total += n;', '  return total;'].join('\n')
    );

    const submitJs = (source: string) => post({ source, language: 'javascript' });

    it('stores a passing submission with its fingerprint', async () => {
      await seedSkillNode();
      const user = await createUser();
      signInAs(user);
      const res = await submitJs(reduceSolution);
      expect((await res.json()).passed).toBe(true);
      const rows = await prisma.codeSubmission.findMany();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        userId: user.id,
        challengeId: 'sum-array',
        source: reduceSolution,
        language: 'javascript',
        passed: true,
        passedCount: 5,
        total: 5,
      });
      expect(rows[0].fingerprint.length).toBeGreaterThan(0);
      expect(rows[0].similarToId).toBeNull();
    });

    it('links a renamed copy from another user to the first', async () => {
      await seedSkillNode();
      signInAs(await createUser());
      await submitJs(reduceSolution);
      signInAs(await createUser());
      const res = await submitJs(renamedSolution);
      const body = await res.json();
      expect(body.passed).toBe(true);
      expect(body).not.toHaveProperty('similarity');
      const [first, second] = await prisma.codeSubmission.findMany({ orderBy: { createdAt: 'asc' } });
      expect(second.similarity).toBeGreaterThanOrEqual(0.9);
      expect(second.similarToId).toBe(first.id);
    });

    it('keeps a different solution low', async () => {
      await seedSkillNode();
      signInAs(await createUser());
      await submitJs(reduceSolution);
      signInAs(await createUser());
      await submitJs(loopSolution);
      const rows = await prisma.codeSubmission.findMany({ orderBy: { createdAt: 'asc' } });
      expect(rows[1].similarity).toBeLessThan(0.6);
    });

    it('never matches the learner against themselves', async () => {
      await seedSkillNode();
      signInAs(await createUser());
      await submitJs(reduceSolution);
      await submitJs(renamedSolution);
      const rows = await prisma.codeSubmission.findMany();
      expect(rows).toHaveLength(2);
      expect(rows.every((r) => r.similarToId === null && r.similarity === 0)).toBe(true);
    });

    it('still grades when the signal itself fails', async () => {
      await seedSkillNode();
      signInAs(await createUser());
      vi.mocked(fingerprint).mockImplementationOnce(() => {
        throw new Error('boom');
      });
      const res = await submitJs(reduceSolution);
      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.passed).toBe(true);
      expect(body.xpAwarded).toBeGreaterThan(0);
      expect(body).not.toHaveProperty('similarity');
      const [row] = await prisma.codeSubmission.findMany();
      expect(row.fingerprint).toEqual([]);
    });

    it('stores a failing submission without a similarity signal', async () => {
      await seedSkillNode();
      const user = await createUser();
      signInAs(user);
      vi.mocked(grader.grade).mockResolvedValue(verdict(false));
      const res = await submit();
      expect((await res.json()).passed).toBe(false);
      const [row] = await prisma.codeSubmission.findMany();
      expect(row).toMatchObject({
        userId: user.id,
        language: 'python',
        passed: false,
        passedCount: 0,
        total: 5,
        similarity: null,
        similarToId: null,
      });
      expect(row.fingerprint).toEqual([]);
    });

    it('compares a pass only with other learners passes, never their failures', async () => {
      await seedSkillNode();
      signInAs(await createUser());
      vi.mocked(grader.grade).mockResolvedValue(verdict(false));
      await submitJs(reduceSolution);
      vi.mocked(grader.grade).mockResolvedValue(verdict(true));
      signInAs(await createUser());
      await submitJs(renamedSolution);
      const rows = await prisma.codeSubmission.findMany({ orderBy: { createdAt: 'asc' } });
      expect(rows.map((r) => r.passed)).toEqual([false, true]);
      expect(rows[1]).toMatchObject({ similarity: 0, similarToId: null });
    });
  });

  describe('history bound', () => {
    it('keeps the newest 30 per learner and challenge and leaves other learners alone', async () => {
      await seedSkillNode();
      const other = await createUser();
      signInAs(other);
      await submit();
      const user = await createUser();
      signInAs(user);
      // The route allows 20 submissions a minute, so the first 30 are seeded directly.
      await prisma.codeSubmission.createMany({
        data: Array.from({ length: 30 }, (_, i) => ({
          userId: user.id,
          challengeId: 'sum-array',
          source: `attempt ${i}`,
          createdAt: new Date(Date.UTC(2026, 0, 1, 0, i)),
        })),
      });
      await submitSource('attempt 30');
      const mine = await prisma.codeSubmission.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(mine).toHaveLength(30);
      expect(mine[0].source).toBe('attempt 1');
      expect(await prisma.codeSubmission.count({ where: { userId: other.id } })).toBe(1);
    });
  });
});
