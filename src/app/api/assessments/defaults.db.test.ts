import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { DEFAULT_SECTIONS } from '@/lib/assessments/defaults';
import type { AttemptDTO } from '@/lib/assessments/types';
import { POST as postStart } from './route';
import { NO_PARAMS, createSkillTree, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

// PISTON_URL is not set here, so a coding section is never dealt.

/** A skill with a full question bank and a test made before the coding section existed. */
async function oldTest() {
  const { first } = await createSkillTree();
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
  // An admin changed the written answer's weight and the quiz's length.
  await prisma.assessmentSection.createMany({
    data: [
      { kind: 'QUIZ' as const, sortOrder: 0, weight: 20, questionCount: 3 },
      { kind: 'RAPID_FIRE' as const, sortOrder: 1, weight: 25, questionCount: 4, timeLimitSec: 60 },
      { kind: 'REASONING' as const, sortOrder: 2, weight: 55, questionCount: 1 },
    ].map((s) => ({ ...s, assessmentId })),
  });
  return { first, assessmentId };
}

const rows = (assessmentId: string) =>
  prisma.assessmentSection.findMany({ where: { assessmentId }, orderBy: { sortOrder: 'asc' } });

describe('default test sections', () => {
  beforeEach(async () => {
    await signInAs(await createUser());
  });

  it('adds the coding row to a test made without it, once, and leaves the other rows alone', async () => {
    const { first, assessmentId } = await oldTest();
    const before = await rows(assessmentId);
    expect(before).toHaveLength(3);

    const start = () => postStart(jsonRequest('/api/assessments', { skill: first.id }), NO_PARAMS);
    expect((await start()).status).toBeLessThan(300);
    const after = await rows(assessmentId);
    const coding = DEFAULT_SECTIONS.find((s) => s.kind === 'CODING');
    expect(after).toHaveLength(4);
    expect(after.filter((r) => r.kind !== 'CODING')).toEqual(before);
    expect(after.find((r) => r.kind === 'CODING')).toMatchObject({
      weight: coding?.weight,
      sortOrder: coding?.sortOrder,
      questionCount: coding?.questionCount,
    });

    // A second start changes nothing, not even the row's id.
    expect((await start()).status).toBeLessThan(300);
    expect(await rows(assessmentId)).toEqual(after);
  });

  it('still deals three sections, scored as before, when the runner is off', async () => {
    const { first } = await oldTest();
    const res = await postStart(jsonRequest('/api/assessments', { skill: first.id }), NO_PARAMS);
    const { attempt } = (await res.json()) as { attempt: AttemptDTO };
    expect(attempt.sections.map((s) => [s.kind, s.weight])).toEqual([
      ['QUIZ', 20],
      ['RAPID_FIRE', 25],
      ['REASONING', 55],
    ]);
  });
});
