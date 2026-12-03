import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';
import { gradeSubmission } from '@/lib/grader';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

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
});
