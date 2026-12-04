import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { echoCard, syncMemory } from '@/lib/play/choice';
import type { AttemptDTO, SprintInfo, SprintMisses } from '@/lib/assessments/types';
import { GET as getSprint, POST as postSprint } from './route';
import { GET as getMisses } from './[attemptId]/misses/route';
import { GET as getAttempt } from '../assessments/attempts/[id]/route';
import { POST as postSection } from '../assessments/attempts/[id]/sections/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const start = (treeSlug: string) => postSprint(jsonRequest('/api/sprint', { treeSlug }), NO_PARAMS);
const startOk = async (slug: string) =>
  ((await (await start(slug)).json()) as { attempt: AttemptDTO }).attempt;
const info = async (slug: string) =>
  (await (await getSprint(getRequest(`/api/sprint?tree=${slug}`), NO_PARAMS)).json()) as SprintInfo;
const misses = (id: string) =>
  getMisses(getRequest(`/api/sprint/${id}/misses`), { params: Promise.resolve({ attemptId: id }) });
const section = (id: string, body: unknown) =>
  postSection(jsonRequest(`/api/assessments/attempts/${id}/sections`, body), ctx(id));
const read = async (id: string) =>
  (
    (await (await getAttempt(getRequest(`/api/assessments/attempts/${id}`), ctx(id))).json()) as {
      attempt: AttemptDTO;
    }
  ).attempt;

let batch = 0;
async function questions(skillId: string, n: number) {
  batch += 1;
  await prisma.question.createMany({
    data: Array.from({ length: n }, (_, i) => ({
      key: `${skillId}-${batch}-${i}`,
      skillId,
      kind: 'QUIZ' as const,
      prompt: `Q ${skillId} ${i}`,
      options: ['a', 'b', 'c'],
      answerIndex: 1,
      explanation: 'SECRET-EXPLANATION',
      practice: true,
    })),
  });
}

async function seed() {
  const made = await createSkillTree();
  await prisma.skillTree.update({ where: { id: made.tree.id }, data: { kind: 'SUBJECT' } });
  const nodes = [made.first, made.second, made.third];
  for (const n of nodes) await questions(n.id, 4);
  const user = await createUser();
  signInAs(user);
  return { ...made, nodes, user };
}

async function paper(treeId: string, published: boolean, skillIds: string[]) {
  batch += 1;
  await prisma.paper.create({
    data: {
      slug: `paper-${batch}`,
      treeId,
      title: 'Paper',
      minutes: 60,
      published,
      questions: {
        create: skillIds.map((skillId, position) => ({
          position,
          skillId,
          kind: 'CHOICE' as const,
          prompt: 'P',
          options: ['a', 'b'],
          answerIndex: 0,
        })),
      },
    },
  });
}

/** Hand in the quiz: the first `right` answers correct, the rest wrong. */
async function handIn(attempt: AttemptDTO, right: number) {
  const n = attempt.sections[0].questionCount;
  await section(attempt.id, { kind: 'QUIZ', action: 'open' });
  await section(attempt.id, {
    kind: 'QUIZ',
    action: 'submit',
    answers: Array.from({ length: n }, (_, i) => (i < right ? 1 : 0)),
  });
}

describe('exam-eve sprint', () => {
  it('ranks topics by paper questions, ignores unpublished papers, and falls back to node order', async () => {
    const { tree, nodes } = await seed();
    const [a, b, c] = nodes;
    expect((await info(tree.slug)).topics.map((t) => t.slug)).toEqual(['first', 'second', 'third']);

    await paper(tree.id, true, [c.id, c.id, b.id]);
    await paper(tree.id, false, [a.id, a.id, a.id, a.id]);
    const ranked = (await info(tree.slug)).topics;
    expect(ranked.map((t) => [t.slug, t.count])).toEqual([['third', 2], ['second', 1], ['first', 0]]);
  });

  it('starts and resumes, keeps the key server-side, and opens the misses sheet only once graded', async () => {
    const { tree } = await seed();
    const attempt = await startOk(tree.slug);
    expect(attempt.type).toBe('SPRINT');
    expect(attempt.sections.map((s) => [s.kind, s.questionCount])).toEqual([['QUIZ', 12]]);
    expect((await startOk(tree.slug)).id).toBe(attempt.id);
    expect((await info(tree.slug)).attemptId).toBe(attempt.id);
    expect(JSON.stringify(await read(attempt.id))).not.toContain('SECRET-EXPLANATION');
    expect((await misses(attempt.id)).status).toBe(409);

    await handIn(attempt, 9);
    const sheet = (await (await misses(attempt.id)).json()) as SprintMisses;
    expect([sheet.score, sheet.maxScore]).toEqual([9, 12]);
    expect(sheet.topics.reduce((n, t) => n + t.missed, 0)).toBe(3);
    expect(sheet.topics[0].questions[0]).toMatchObject({ answerIndex: 1, chosen: 0, explanation: 'SECRET-EXPLANATION' });
    const missed = sheet.topics.map((t) => t.missed);
    expect(missed).toEqual([...missed].sort((x, y) => y - x));
    expect((await info(tree.slug)).last).toMatchObject({ attemptId: attempt.id, score: 9, maxScore: 12 });

    // Someone else cannot read it.
    signInAs(await createUser());
    expect((await misses(attempt.id)).status).toBe(404);
  });

  it('schedules echoes on missed topics only, once, never later, and the echo deal offers them', async () => {
    const { tree, nodes, user } = await seed();
    const attempt = await startOk(tree.slug);
    // One wrong answer on exactly one topic.
    const dealt = (await prisma.attemptSection.findFirstOrThrow({ where: { attemptId: attempt.id } })).questionIds;
    const wrongOne = (await prisma.question.findUniqueOrThrow({ where: { id: dealt[0] } })).skillId;
    const later = new Date(Date.now() + 5 * 86_400_000);
    const sooner = new Date(Date.now() - 86_400_000);
    const other = nodes.find((n) => n.id !== wrongOne)!;
    await prisma.nodeMemory.create({ data: { userId: user.id, skillId: other.id, dueAt: later } });
    await prisma.nodeMemory.create({ data: { userId: user.id, skillId: wrongOne, dueAt: later, box: 3, lapses: 2 } });
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    await section(attempt.id, {
      kind: 'QUIZ',
      action: 'submit',
      answers: dealt.map((_, i) => (i === 0 ? 0 : 1)),
    });

    const rows = await prisma.nodeMemory.findMany({ where: { userId: user.id } });
    const row = (id: string) => rows.find((r) => r.skillId === id)!;
    expect(rows).toHaveLength(2);
    expect(row(wrongOne).dueAt.getTime()).toBeLessThanOrEqual(Date.now());
    expect([row(wrongOne).box, row(wrongOne).lapses]).toEqual([3, 2]);
    expect(row(other.id).dueAt.getTime()).toBe(later.getTime());

    const learner = {
      userId: user.id,
      passed: new Set<string>(),
      now: new Date(),
      openNodes: async () => [],
    };
    expect((await echoCard.candidates(learner)).map((c) => c.skillId)).toEqual([wrongOne]);

    // A later, earlier-due row is not pushed back by a second sprint.
    await prisma.nodeMemory.update({ where: { id: row(wrongOne).id }, data: { dueAt: sooner } });
    await prisma.assessmentAttempt.update({ where: { id: attempt.id }, data: { startedAt: new Date(0) } });
    const second = await startOk(tree.slug);
    await handIn(second, 0);
    expect((await prisma.nodeMemory.findUniqueOrThrow({ where: { id: row(wrongOne).id } })).dueAt.getTime()).toBe(sooner.getTime());
  });

  it('schedules echoes when the clock runs out', async () => {
    const { tree, user } = await seed();
    const attempt = await startOk(tree.slug);
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    await prisma.assessmentAttempt.update({
      where: { id: attempt.id },
      data: { deadlineAt: new Date(Date.now() - 60_000) },
    });
    expect((await read(attempt.id)).status).toBe('GRADED');
    expect(await prisma.nodeMemory.count({ where: { userId: user.id } })).toBe(3);
    // Reading again changes nothing: the close ran once.
    await read(attempt.id);
    expect(await prisma.nodeMemory.count({ where: { userId: user.id } })).toBe(3);
  });

  it('refuses a subject with fewer than five practice questions and a skill tree', async () => {
    const { tree } = await createSkillTree();
    signInAs(await createUser());
    expect((await start(tree.slug)).status).toBe(404); // a skill tree is not a subject
    await prisma.skillTree.update({ where: { id: tree.id }, data: { kind: 'SUBJECT' } });
    expect((await start(tree.slug)).status).toBe(409);
  });

  it('ignores papers of another college and of a college where the learner is pending', async () => {
    const { tree, nodes, user } = await seed();
    const college = (slug: string) =>
      prisma.college.create({ data: { slug, name: slug, status: 'APPROVED' } });
    const mine = await college('mine');
    const other = await college('other');
    batch += 1;
    const owned = (collegeId: string, skillId: string) =>
      prisma.paper.create({
        data: {
          slug: `cp-${batch}-${collegeId}`,
          treeId: tree.id,
          collegeId,
          title: 'College paper',
          minutes: 60,
          published: true,
          questions: {
            create: [0, 1, 2].map((position) => ({
              position,
              skillId,
              kind: 'CHOICE' as const,
              prompt: 'P',
              options: ['a', 'b'],
              answerIndex: 0,
            })),
          },
        },
      });
    await owned(other.id, nodes[2].id);
    await owned(mine.id, nodes[1].id);
    await prisma.collegeMember.create({ data: { collegeId: mine.id, userId: user.id, status: 'PENDING' } });
    expect((await info(tree.slug)).topics.map((t) => t.count)).toEqual([0, 0, 0]);
    await prisma.collegeMember.update({ where: { userId: user.id }, data: { status: 'ACTIVE', verifiedBy: 'COLLEGE_ADMIN', verifiedAt: new Date() },
    });
    expect((await info(tree.slug)).topics[0]).toMatchObject({ slug: 'second', count: 3 });
  });

  it('lists a blank answer on the sheet and schedules its echo', async () => {
    const { tree, user } = await seed();
    const attempt = await startOk(tree.slug);
    const n = attempt.sections[0].questionCount;
    await section(attempt.id, { kind: 'QUIZ', action: 'open' });
    await section(attempt.id, {
      kind: 'QUIZ',
      action: 'submit',
      answers: Array.from({ length: n }, (_, i) => (i === 0 ? null : 1)),
    });
    const sheet = (await (await misses(attempt.id)).json()) as SprintMisses;
    expect(sheet.topics).toHaveLength(1);
    expect(sheet.topics[0].questions[0].chosen).toBeNull();
    expect(await prisma.nodeMemory.findMany({ where: { userId: user.id } })).toHaveLength(1);
  });

  it('never dims an unproven node on a lapse, and still dims a proven one', async () => {
    const { nodes, user } = await seed();
    const [unproven, proven] = nodes;
    await prisma.userSkillProgress.create({
      data: { userId: user.id, skillId: proven.id, status: 'COMPLETED', progressPercent: 100, completedAt: new Date() },
    });
    const overdue = new Date(Date.now() - 5 * 86_400_000);
    for (const n of [unproven, proven]) {
      await prisma.nodeMemory.create({ data: { userId: user.id, skillId: n.id, dueAt: overdue, lapses: 1 } });
    }
    await syncMemory(user.id, new Date());
    const row = (id: string) => prisma.nodeMemory.findFirstOrThrow({ where: { userId: user.id, skillId: id } });
    expect(await row(unproven.id)).toMatchObject({ lapses: 2, dimmedAt: null });
    expect((await row(proven.id)).dimmedAt).not.toBeNull();
  });
});
