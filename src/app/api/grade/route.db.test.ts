import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';
import { fingerprint } from '@/lib/assessments/similarity';
import { gradeSubmission } from '@/lib/grader';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

vi.mock('@/lib/assessments/similarity', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/assessments/similarity')>();
  return { ...actual, fingerprint: vi.fn(actual.fingerprint) };
});

vi.mock('@/lib/grader', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/grader')>();
  return { ...actual, gradeSubmission: vi.fn(actual.gradeSubmission) };
});

const submitSource = (source: string) =>
  POST(jsonRequest('/api/grade', { challengeId: 'sum-array', source }), NO_PARAMS);

const submit = () => submitSource('function sumArray() {}');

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
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('refuses an anonymous caller before anything else', async () => {
    vi.stubEnv('GRADER_ENABLED', 'true');
    expect((await submit()).status).toBe(401);
  });

  it('runs nothing while the grader is switched off', async () => {
    vi.stubEnv('GRADER_ENABLED', '');
    signInAs(await createUser());
    const res = await submit();
    expect(res.status).toBe(503);
  });

  it('refuses a challenge with no skill node before running anything', async () => {
    vi.stubEnv('GRADER_ENABLED', 'true');
    signInAs(await createUser());
    vi.mocked(gradeSubmission).mockClear();
    const res = await submit();
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain('not linked to a skill');
    expect(gradeSubmission).not.toHaveBeenCalled();
  });

  describe('similarity signal', () => {
    const reduceSolution = [
      'function sumArray(nums) {',
      '  return nums.reduce((total, n) => total + n, 0);',
      '}',
    ].join('\n');
    const renamedSolution = [
      '// same idea',
      'function sumArray(values) { return values.reduce((acc, v) => acc + v, 0); }',
    ].join('\n');
    const loopSolution = [
      'function sumArray(nums) {',
      '  let total = 0;',
      '  for (const n of nums) total += n;',
      '  return total;',
      '}',
    ].join('\n');

    async function setup() {
      vi.stubEnv('GRADER_ENABLED', 'true');
      await seedSkillNode();
    }

    it('stores a passing submission with its fingerprint', async () => {
      await setup();
      const user = await createUser();
      signInAs(user);
      const res = await submitSource(reduceSolution);
      expect((await res.json()).passed).toBe(true);
      const rows = await prisma.codeSubmission.findMany();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ userId: user.id, challengeId: 'sum-array', source: reduceSolution });
      expect(rows[0].fingerprint.length).toBeGreaterThan(0);
      expect(rows[0].similarToId).toBeNull();
    });

    it('links a renamed copy from another user to the first', async () => {
      await setup();
      signInAs(await createUser());
      await submitSource(reduceSolution);
      signInAs(await createUser());
      const res = await submitSource(renamedSolution);
      const body = await res.json();
      expect(body.passed).toBe(true);
      expect(body).not.toHaveProperty('similarity');
      const [first, second] = await prisma.codeSubmission.findMany({ orderBy: { createdAt: 'asc' } });
      expect(second.similarity).toBeGreaterThanOrEqual(0.9);
      expect(second.similarToId).toBe(first.id);
    });

    it('keeps a different solution low', async () => {
      await setup();
      signInAs(await createUser());
      await submitSource(reduceSolution);
      signInAs(await createUser());
      await submitSource(loopSolution);
      const rows = await prisma.codeSubmission.findMany({ orderBy: { createdAt: 'asc' } });
      expect(rows[1].similarity).toBeLessThan(0.6);
    });

    it('never matches the learner against themselves', async () => {
      await setup();
      signInAs(await createUser());
      await submitSource(reduceSolution);
      await submitSource(renamedSolution);
      const rows = await prisma.codeSubmission.findMany();
      expect(rows).toHaveLength(2);
      expect(rows.every((r) => r.similarToId === null && r.similarity === 0)).toBe(true);
    });

    it('still grades when the signal itself fails', async () => {
      await setup();
      signInAs(await createUser());
      vi.mocked(fingerprint).mockImplementationOnce(() => {
        throw new Error('boom');
      });
      const res = await submitSource(reduceSolution);
      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.passed).toBe(true);
      expect(body.xpAwarded).toBeGreaterThan(0);
      expect(body).not.toHaveProperty('similarity');
      const [row] = await prisma.codeSubmission.findMany();
      expect(row.fingerprint).toEqual([]);
    });

    it('stores nothing for a failing submission', async () => {
      await setup();
      signInAs(await createUser());
      const res = await submit();
      expect((await res.json()).passed).toBe(false);
      expect(await prisma.codeSubmission.count()).toBe(0);
    });
  });
});
