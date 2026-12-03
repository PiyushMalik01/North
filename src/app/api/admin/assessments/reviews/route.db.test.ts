import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { DEFAULT_SECTIONS } from '@/lib/assessments/defaults';
import { GET, POST } from './route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const post = (body: unknown) => POST(jsonRequest('/api/admin/assessments/reviews', body), NO_PARAMS);
const list = () => GET(getRequest('/api/admin/assessments/reviews'), NO_PARAMS);

/** An attempt that passed both quizzes and is waiting on its written answer. */
async function pending() {
  const { first } = await createSkillTree();
  const learner = await createUser();
  const question = await prisma.question.create({
    data: {
      key: `${first.id}-reasoning`,
      skillId: first.id,
      kind: 'REASONING',
      prompt: 'Explain it',
      rubric: ['Names the cause'],
    },
  });
  const assessmentId = `skill:${first.id}`;
  await prisma.assessment.create({
    data: {
      id: assessmentId,
      type: 'SKILL',
      title: first.name,
      description: 'Test',
      skillId: first.id,
      difficulty: 'BEGINNER',
      points: 100,
      sections: { create: DEFAULT_SECTIONS },
    },
  });
  const attempt = await prisma.assessmentAttempt.create({
    data: {
      userId: learner.id,
      assessmentId,
      status: 'PENDING_REVIEW',
      submittedAt: new Date(),
      sections: {
        create: [
          { kind: 'QUIZ', questionIds: [], maxScore: 4, score: 4, submittedAt: new Date() },
          { kind: 'RAPID_FIRE', questionIds: [], maxScore: 4, score: 4, submittedAt: new Date() },
          {
            kind: 'REASONING',
            questionIds: [question.id],
            maxScore: 100,
            answers: 'Line one\nLine two',
            submittedAt: new Date(),
            needsReview: true,
            confidence: 0.4,
            feedback: 'Suggested score 30/100. Thin.',
          },
        ],
      },
    },
    include: { sections: true },
  });
  const section = attempt.sections.find((s) => s.kind === 'REASONING')!;
  return { learner, attempt, section, skill: first };
}

describe('admin assessment reviews', () => {
  it('refuses a signed-out caller and a student', async () => {
    const { section } = await pending();
    const body = { sectionId: section.id, scorePercent: 80, feedback: 'ok' };
    signOut();
    expect((await list()).status).toBe(401);
    expect((await post(body)).status).toBe(401);
    signInAs(await createUser());
    expect((await list()).status).toBe(403);
    expect((await post(body)).status).toBe(403);
  });

  it('rejects bad input and unknown sections', async () => {
    signInAs(await createUser('ADMIN'));
    const bad = [
      { sectionId: 'x', scorePercent: 101, feedback: 'ok' },
      { sectionId: 'x', scorePercent: 50.5, feedback: 'ok' },
      { sectionId: 'x', scorePercent: 50, feedback: '   ' },
      { sectionId: 'x', scorePercent: 50, feedback: 'a'.repeat(1001) },
      { scorePercent: 50, feedback: 'ok' },
    ];
    for (const body of bad) expect((await post(body)).status).toBe(400);
    expect((await post({ sectionId: 'nope', scorePercent: 50, feedback: 'ok' })).status).toBe(404);
  });

  it('lists the waiting answer with the question and the suggestion', async () => {
    const { section, learner, skill } = await pending();
    signInAs(await createUser('ADMIN'));
    const { items } = (await (await list()).json()) as { items: Record<string, unknown>[] };
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: section.id,
      learner: learner.name,
      skill: skill.name,
      prompt: 'Explain it',
      rubric: ['Names the cause'],
      answer: 'Line one\nLine two',
      suggestion: { confidence: 0.4, feedback: 'Suggested score 30/100. Thin.' },
    });
  });

  it('grades the attempt, pays XP and refuses a second review', async () => {
    const { section, attempt, learner, skill } = await pending();
    const admin = await createUser('ADMIN');
    signInAs(admin);
    const res = await post({ sectionId: section.id, scorePercent: 100, feedback: 'Well done.' });
    expect(res.status).toBe(200);

    expect(await prisma.assessmentAttempt.findUnique({ where: { id: attempt.id } })).toMatchObject({
      status: 'GRADED',
      scorePercent: 100,
      passed: true,
    });
    expect(await prisma.attemptSection.findUnique({ where: { id: section.id } })).toMatchObject({
      score: 100,
      needsReview: false,
      reviewedById: admin.id,
      feedback: 'Well done.',
    });
    expect((await prisma.userProfile.findUnique({ where: { userId: learner.id } }))?.xp).toBe(
      skill.xp
    );
    expect(
      ((await (await list()).json()) as { items: unknown[] }).items
    ).toHaveLength(0);
    expect((await post({ sectionId: section.id, scorePercent: 10, feedback: 'again' })).status).toBe(
      409
    );
  });
});
