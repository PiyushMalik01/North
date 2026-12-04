import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GRACE_MS } from '@/lib/assessments/scoring';
import { seedPapers } from '../../../../prisma/seeds/papers';
import type { SeedPaper } from '../../../../prisma/seeds/data/papers/types';
import { GET as listRoute } from './route';
import { GET as paperRoute } from './[slug]/route';
import { POST as startRoute } from './[slug]/attempts/route';
import { GET as attemptRoute, POST as attemptPost } from './attempts/[id]/route';
import { GET as adminList, POST as adminCreate } from '../admin/papers/route';
import { DELETE as adminDelete, GET as adminGet, PUT as adminPut } from '../admin/papers/[id]/route';
import { NO_PARAMS, createSkillTree, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { addMember, addPending, createCollege } from '@/test/db/college-members';
import { signInAs } from '@/test/db/session';

vi.spyOn(console, 'log').mockImplementation(() => {});

const ctx = <T extends Record<string, string>>(p: T) => ({ params: Promise.resolve(p) });
const json = async (r: Response) => (await r.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const body = (method: string, url: string, b?: unknown) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: b === undefined ? undefined : JSON.stringify(b),
  });

const list = async (tree: string) => json(await listRoute(getRequest(`/api/papers?tree=${tree}`), NO_PARAMS));
const getPaper = (slug: string, q = '') => paperRoute(getRequest(`/api/papers/${slug}${q}`), ctx({ slug }));
const start = (slug: string) => startRoute(jsonRequest(`/api/papers/${slug}/attempts`, {}), ctx({ slug }));
const startId = async (slug: string) => (await json(await start(slug))).attempt.id as string;
const act = (id: string, b: unknown) => attemptPost(jsonRequest(`/api/papers/attempts/${id}`, b), ctx({ id }));
const getAttempt = (id: string) => attemptRoute(getRequest(`/api/papers/attempts/${id}`), ctx({ id }));
const expire = (id: string) =>
  prisma.paperAttempt.update({ where: { id }, data: { deadlineAt: new Date(Date.now() - GRACE_MS - 60_000) } });

/** A published subject tree with a paper: two choice questions (2 marks key 1, 3 marks key 0) and one written (5 marks). */
async function seed(options: { published?: boolean; collegeId?: string; questions?: boolean; treePublished?: boolean } = {}) {
  const made = await createSkillTree({ published: options.treePublished });
  await prisma.skillTree.update({ where: { id: made.tree.id }, data: { kind: 'SUBJECT' } });
  const paper = await prisma.paper.create({
    data: {
      slug: `paper-${made.tree.slug}`,
      treeId: made.tree.id,
      collegeId: options.collegeId,
      title: 'Paper',
      minutes: 30,
      published: options.published ?? true,
      questions:
        options.questions === false
          ? undefined
          : {
              create: [
                { position: 0, kind: 'CHOICE', prompt: 'A', options: ['a', 'b', 'c'], answerIndex: 1, explanation: 'SECRET-EXP', marks: 2, skillId: made.first.id },
                { position: 1, kind: 'CHOICE', prompt: 'B', options: ['a', 'b'], answerIndex: 0, explanation: 'SECRET-EXP', marks: 3 },
                { position: 2, kind: 'WRITTEN', prompt: 'C', explanation: 'SECRET-MODEL', rubric: ['SECRET-POINT'], marks: 5 },
              ],
            },
    },
    include: { questions: { orderBy: { position: 'asc' } } },
  });
  const [qa, qb, qc] = paper.questions;
  const user = await createUser();
  signInAs(user);
  return { ...made, paper, qa, qb, qc, user };
}

describe('paper read rule', () => {
  it('serves a published platform paper and hides unpublished, unreadable-tree and other-college papers', async () => {
    const s = await seed();
    expect((await list(s.tree.slug)).papers.map((p: { slug: string }) => p.slug)).toEqual([s.paper.slug]);
    expect((await getPaper(s.paper.slug)).status).toBe(200);

    await prisma.paper.update({ where: { id: s.paper.id }, data: { published: false } });
    expect((await getPaper(s.paper.slug)).status).toBe(404);
    expect((await list(s.tree.slug)).papers).toEqual([]);

    const hidden = await seed({ treePublished: false });
    expect((await getPaper(hidden.paper.slug)).status).toBe(404);
    expect((await listRoute(getRequest(`/api/papers?tree=${hidden.tree.slug}`), NO_PARAMS)).status).toBe(404);
  });

  it('keeps a college paper for ACTIVE members of that college, and admins read every published one', async () => {
    const college = await createCollege('a.edu');
    const other = await createCollege('b.edu');
    const s = await seed({ collegeId: college.id });
    expect((await getPaper(s.paper.slug)).status).toBe(404);
    signInAs(await addPending(college.id));
    expect((await getPaper(s.paper.slug)).status).toBe(404);
    signInAs(await addMember(other.id));
    expect((await getPaper(s.paper.slug)).status).toBe(404);
    signInAs(await addMember(college.id));
    expect((await getPaper(s.paper.slug)).status).toBe(200);
    signInAs(await createUser('ADMIN'));
    expect((await getPaper(s.paper.slug)).status).toBe(200);
  });
});

describe('keys stay on the server until hand-in', () => {
  it('leaves no key in the list, the paper, the attempt or the save response', async () => {
    const s = await seed();
    const texts = [JSON.stringify(await list(s.tree.slug)), await (await getPaper(s.paper.slug)).text()];
    const id = await startId(s.paper.slug);
    texts.push(await (await getAttempt(id)).text());
    texts.push(await (await act(id, { action: 'save', answers: { [s.qa.id]: 1 } })).text());
    for (const t of texts) expect(t).not.toMatch(/SECRET|answerIndex|rubric/);
    const open = await json(await getAttempt(id));
    expect(open.attempt.questions ?? open.attempt.paper.questions).toHaveLength(3);
  });

  it('refuses solutions during a running attempt and serves them after hand-in', async () => {
    const s = await seed();
    const id = await startId(s.paper.slug);
    expect((await getPaper(s.paper.slug, '?solutions=1')).status).toBe(409);
    await act(id, { action: 'submit' });
    const solved = await json(await getPaper(s.paper.slug, '?solutions=1'));
    expect(solved.paper.questions[0]).toMatchObject({ answerIndex: 1, explanation: 'SECRET-EXP' });
    expect(solved.paper.questions[2].rubric).toEqual(['SECRET-POINT']);
  });
});

describe('start, save, clock', () => {
  it('resumes a running attempt, creates one for two starts at once, and refuses an empty paper', async () => {
    const s = await seed();
    const ids = await Promise.all([startId(s.paper.slug), startId(s.paper.slug)]);
    expect(ids[0]).toBe(ids[1]);
    expect(await prisma.paperAttempt.count({ where: { userId: s.user.id } })).toBe(1);
    const a = await prisma.paperAttempt.findUniqueOrThrow({ where: { id: ids[0] } });
    expect(a.deadlineAt.getTime() - a.startedAt.getTime()).toBe(30 * 60_000);
    const empty = await seed({ questions: false });
    expect((await start(empty.paper.slug)).status).toBe(409);
  });

  it('validates saved answers against the paper', async () => {
    const s = await seed();
    const id = await startId(s.paper.slug);
    const save = async (answers: unknown) => (await act(id, { action: 'save', answers })).status;
    expect(await save({ [s.qc.id]: 'kept', nope: 1 })).toBe(200);
    expect((await prisma.paperAttempt.findUniqueOrThrow({ where: { id } })).answers).toEqual({ [s.qc.id]: 'kept' });
    expect(await save({ [s.qa.id]: 1.5 })).toBe(400);
    expect(await save({ [s.qa.id]: 3 })).toBe(400);
    expect(await save({ [s.qa.id]: -1 })).toBe(400);
    expect(await save({ [s.qa.id]: 'x' })).toBe(400);
    expect(await save({ [s.qc.id]: 4 })).toBe(400);
    expect(await save({ [s.qc.id]: 'x'.repeat(5001) })).toBe(400);
    expect(await save({ [s.qa.id]: 1, [s.qc.id]: 'text' })).toBe(200);
    expect(await save({ [s.qb.id]: null })).toBe(200);
    expect((await prisma.paperAttempt.findUniqueOrThrow({ where: { id } })).answers).toEqual({
      [s.qa.id]: 1,
      [s.qb.id]: null,
      [s.qc.id]: 'text',
    });
    expect((await act(id, { action: 'save', answers: {}, extra: 1 })).status).toBe(400);
  });

  it('closes an expired attempt on what was saved, refuses save and submit, and grades once', async () => {
    const s = await seed();
    const id = await startId(s.paper.slug);
    await act(id, { action: 'save', answers: { [s.qa.id]: 1 } });
    await expire(id);
    expect((await act(id, { action: 'save', answers: { [s.qa.id]: 0 } })).status).toBe(409);
    const closed = await prisma.paperAttempt.findUniqueOrThrow({ where: { id } });
    expect(closed).toMatchObject({ status: 'GRADED', timedOut: true, score: 2, maxScore: 5 });
    expect(closed.submittedAt).toEqual(closed.deadlineAt);

    const again = await seed();
    const id2 = await startId(again.paper.slug);
    await act(id2, { action: 'save', answers: { [again.qb.id]: 0 } });
    await expire(id2);
    expect((await act(id2, { action: 'submit', answers: { [again.qa.id]: 1 } })).status).toBe(409);
    expect((await prisma.paperAttempt.findUniqueOrThrow({ where: { id: id2 } })).score).toBe(3);

    const third = await seed();
    const id3 = await startId(third.paper.slug);
    await act(id3, { action: 'save', answers: { [third.qa.id]: 1 } });
    await expire(id3);
    const both = await Promise.all([getAttempt(id3), getAttempt(id3)]);
    expect(both.map((r) => r.status)).toEqual([200, 200]);
    const [x, y] = [await json(both[0]), await json(both[1])];
    expect(x.attempt).toMatchObject({ status: 'GRADED', timedOut: true, score: 2 });
    expect(y.attempt.submittedAt).toBe(x.attempt.submittedAt);
    // A new start after an expired one closes it and begins another.
    expect(await startId(third.paper.slug)).not.toBe(id3);
  });
});

describe('grading and self-marking', () => {
  it('sums the marks of correct choices, is idempotent, and counts as a play day with no XP', async () => {
    const s = await seed();
    const id = await startId(s.paper.slug);
    const first = await json(await act(id, { action: 'submit', answers: { [s.qa.id]: 1, [s.qb.id]: 1, [s.qc.id]: 'essay' } }));
    expect(first.attempt).toMatchObject({ status: 'GRADED', score: 2, maxScore: 5, timedOut: false });
    expect(first.attempt.paper.questions[0].answerIndex).toBe(1);
    const second = await json(await act(id, { action: 'submit', answers: { [s.qb.id]: 0 } }));
    expect(second.attempt.score).toBe(2);
    expect(await prisma.activityLog.count({ where: { userId: s.user.id, action: 'play.paper' } })).toBe(1);
    expect((await act(id, { action: 'save', answers: {} })).status).toBe(409);
  });

  it('keeps self-marks inside the question marks and never changes the score', async () => {
    const s = await seed();
    const id = await startId(s.paper.slug);
    expect((await act(id, { action: 'mark', marks: { [s.qc.id]: 1 } })).status).toBe(409);
    await act(id, { action: 'submit', answers: { [s.qa.id]: 1 } });
    expect((await act(id, { action: 'mark', marks: { [s.qc.id]: 6 } })).status).toBe(400);
    expect((await act(id, { action: 'mark', marks: { [s.qc.id]: -1 } })).status).toBe(400);
    expect((await act(id, { action: 'mark', marks: { [s.qa.id]: 1 } })).status).toBe(400);
    const ok = await json(await act(id, { action: 'mark', marks: { [s.qc.id]: 4 } }));
    expect(ok.attempt).toMatchObject({ score: 2, maxScore: 5, selfMarks: { [s.qc.id]: 4 } });
  });

  it('answers 404 to another learner', async () => {
    const s = await seed();
    const id = await startId(s.paper.slug);
    signInAs(await createUser());
    expect((await getAttempt(id)).status).toBe(404);
    expect((await act(id, { action: 'submit' })).status).toBe(404);
    expect((await act(id, { action: 'save', answers: {} })).status).toBe(404);
  });

  it('lists the best graded score, the attempt count and the running attempt', async () => {
    const s = await seed();
    const a = await startId(s.paper.slug);
    await act(a, { action: 'submit', answers: { [s.qb.id]: 0 } });
    const b = await startId(s.paper.slug);
    const row = (await list(s.tree.slug)).papers[0];
    expect(row).toMatchObject({ questions: 3, choiceMarks: 5, writtenMarks: 5, score: 3, maxScore: 5, attempts: 2, runningAttemptId: b });
  });
});

describe('admin papers', () => {
  const question = (n: number, extra: object = {}) => ({
    kind: 'CHOICE', prompt: `Q${n}`, options: ['x', 'y'], answerIndex: 0, marks: 1, ...extra,
  });

  it('creates unpublished, replaces fields and the ordered questions in one call, and deletes', async () => {
    const s = await seed();
    signInAs(await createUser('ADMIN'));
    const created = await adminCreate(jsonRequest('/api/admin/papers', {
      slug: 'new-one', treeSlug: s.tree.slug, title: 'New', source: 'NORTH_PRACTICE', minutes: 20,
    }), NO_PARAMS);
    expect(created.status).toBe(201);
    const { id } = (await json(created)).paper;
    expect((await prisma.paper.findUniqueOrThrow({ where: { id } })).published).toBe(false);
    const put = (b: unknown) => adminPut(body('PUT', `/api/admin/papers/${id}`, b), ctx({ id }));
    const fields = { title: 'New', source: 'NORTH_PRACTICE', minutes: 20 };

    expect((await put({ ...fields, published: true, questions: [] })).status).toBe(400);
    const w = { kind: 'WRITTEN', prompt: 'W', explanation: 'model', rubric: ['p1'], marks: 4 };
    const one = await json(await put({ ...fields, published: false, questions: [question(1), question(2), w] }));
    const [q1, q2, q3] = one.paper.questions as { id: string; prompt: string }[];

    // Reorder (q3, q1), update q1, drop q2, create a new one at the end, publish.
    const two = await put({
      ...fields, title: 'Renamed', published: true,
      questions: [{ ...w, id: q3.id }, question(1, { id: q1.id, prompt: 'Q1b', skillId: s.first.id }), question(4)],
    });
    expect(two.status).toBe(200);
    const after = (await json(two)).paper;
    expect(after).toMatchObject({ title: 'Renamed', published: true });
    expect(after.questions.map((q: { prompt: string; position: number }) => [q.position, q.prompt])).toEqual([[0, 'W'], [1, 'Q1b'], [2, 'Q4']]);
    expect(after.questions[0].id).toBe(q3.id);
    expect(after.questions[1].id).toBe(q1.id);
    expect(await prisma.paperQuestion.count({ where: { id: q2.id } })).toBe(0);

    const read = await adminGet(getRequest('/x'), ctx({ id }));
    expect(read.status).toBe(200);
    expect((await json(read)).paper.attempts).toBe(0);
    expect((await json(await adminList(getRequest('/x'), NO_PARAMS))).papers.some((p: { id: string }) => p.id === id)).toBe(true);
    expect((await adminDelete(body('DELETE', '/x'), ctx({ id }))).status).toBe(200);
    expect(await prisma.paper.count({ where: { id } })).toBe(0);
  });

  it('rejects bad questions and a foreign topic, and keeps admin routes for admins', async () => {
    const s = await seed();
    const other = await createSkillTree();
    signInAs(await createUser('ADMIN'));
    const id = s.paper.id;
    const put = (questions: unknown[], extra: object = {}) =>
      adminPut(body('PUT', `/x`, { title: 'T', source: 'COLLEGE_EXAM', minutes: 10, published: false, questions, ...extra }), ctx({ id }));
    expect((await put([question(1, { options: ['x', 'x'] })])).status).toBe(400);
    expect((await put([question(1, { answerIndex: 2 })])).status).toBe(400);
    expect((await put([question(1, { rubric: ['p'] })])).status).toBe(400);
    expect((await put([{ kind: 'WRITTEN', prompt: 'W', explanation: 'm', rubric: [], marks: 1 }])).status).toBe(400);
    expect((await put([{ kind: 'WRITTEN', prompt: 'W', explanation: 'm', rubric: ['p'], marks: 1, options: ['a', 'b'] }])).status).toBe(400);
    expect((await put([question(1, { marks: 101 })])).status).toBe(400);
    expect((await put([question(1)], { sourceUrl: 'http://x.edu/p.pdf' })).status).toBe(400);
    expect((await put([question(1)], { source: 'NORTH_PRACTICE', year: 2020 })).status).toBe(400);
    expect((await put([question(1, { skillId: other.first.id })])).status).toBe(400);
    expect((await put([question(1, { id: 'not-mine' })])).status).toBe(400);
    expect((await put([question(1)], { year: 2020, sourceUrl: 'https://x.edu/p.pdf' })).status).toBe(200);

    signInAs(await createUser());
    expect((await adminList(getRequest('/x'), NO_PARAMS)).status).toBe(403);
  });
});

describe('paper seed', () => {
  it('writes twice without change and keeps an admin unpublish', async () => {
    const s = await seed();
    const data: SeedPaper[] = [
      {
        slug: 'seeded-1', subject: s.tree.slug, title: 'Seeded', minutes: 60,
        questions: [
          { kind: 'CHOICE', topic: 'first', prompt: 'P', options: ['a', 'b', 'c', 'd'], answer: 2, explanation: 'E', marks: 1 },
          { kind: 'WRITTEN', topic: 'second', prompt: 'W', modelAnswer: 'M', rubric: ['r1', 'r2', 'r3'], marks: 7 },
        ],
      },
    ];
    const snap = () => prisma.paper.findUniqueOrThrow({ where: { slug: 'seeded-1' }, include: { questions: { orderBy: { position: 'asc' } } } });
    await seedPapers(prisma, data);
    const one = await snap();
    expect(one).toMatchObject({ published: true, source: 'NORTH_PRACTICE' });
    await seedPapers(prisma, data);
    const strip = (p: Awaited<ReturnType<typeof snap>>) => ({ ...p, updatedAt: 0, questions: p.questions.map((q) => ({ ...q, updatedAt: 0 })) });
    expect(strip(await snap())).toEqual(strip(one));

    await prisma.paper.update({ where: { id: one.id }, data: { published: false } });
    await seedPapers(prisma, data);
    expect((await snap()).published).toBe(false);

    await expect(seedPapers(prisma, [{ ...data[0], slug: 'bad', questions: [{ ...data[0].questions[0], topic: 'nope' }] }])).rejects.toThrow(/unknown topic/);
    await expect(seedPapers(prisma, [{ ...data[0], slug: 'bad2', subject: 'nope' }])).rejects.toThrow(/unknown subject/);
  });
});

describe('review fixes', () => {
  it('settles an expired attempt before the solutions gate, and keeps a save inside the grace', async () => {
    const s = await seed();
    const id = await startId(s.paper.slug);
    const at = (ms: number) => prisma.paperAttempt.update({ where: { id }, data: { deadlineAt: new Date(Date.now() - ms) } });
    await at(GRACE_MS - 5000);
    expect((await act(id, { action: 'save', answers: { [s.qa.id]: 1 } })).status).toBe(200);
    await at(GRACE_MS + 5000);
    expect((await getPaper(s.paper.slug, '?solutions=1')).status).toBe(200);
    expect(await prisma.paperAttempt.findUniqueOrThrow({ where: { id } })).toMatchObject({ status: 'GRADED', timedOut: true });
    expect((await act(id, { action: 'save', answers: { [s.qa.id]: 0 } })).status).toBe(409);
  });

  it('stops save, submit and mark after the paper is unpublished, and writes nothing', async () => {
    const s = await seed();
    const id = await startId(s.paper.slug);
    await act(id, { action: 'save', answers: { [s.qa.id]: 1 } });
    await prisma.paper.update({ where: { id: s.paper.id }, data: { published: false } });
    const before = await prisma.paperAttempt.findUniqueOrThrow({ where: { id } });
    expect((await act(id, { action: 'save', answers: { [s.qa.id]: 0 } })).status).toBe(404);
    expect((await act(id, { action: 'submit' })).status).toBe(404);
    expect((await act(id, { action: 'mark', marks: { [s.qc.id]: 1 } })).status).toBe(404);
    expect(await prisma.paperAttempt.findUniqueOrThrow({ where: { id } })).toEqual(before);
  });

  it('gives an admin 404 for a paper on an unpublished tree', async () => {
    const s = await seed({ treePublished: false });
    signInAs(await createUser('ADMIN'));
    expect((await getPaper(s.paper.slug)).status).toBe(404);
  });

  it('refuses an admin PUT with a question id of another paper, and a non-admin on the admin routes', async () => {
    const a = await seed();
    const b = await seed();
    signInAs(await createUser('ADMIN'));
    const res = await adminPut(
      body('PUT', '/x', {
        title: 'T', source: 'COLLEGE_EXAM', minutes: 10, published: false,
        questions: [{ kind: 'CHOICE', id: b.qa.id, prompt: 'hijack', options: ['x', 'y'], answerIndex: 0, marks: 1 }],
      }),
      ctx({ id: a.paper.id })
    );
    expect(res.status).toBe(400);
    expect((await prisma.paperQuestion.findUniqueOrThrow({ where: { id: b.qa.id } })).prompt).toBe('A');
    expect(await prisma.paperQuestion.count({ where: { paperId: a.paper.id } })).toBe(3);
    signInAs(await createUser());
    expect((await adminGet(getRequest('/x'), ctx({ id: a.paper.id }))).status).toBe(403);
  });

  it('keeps both answers of two saves at once for different questions', async () => {
    const s = await seed();
    const id = await startId(s.paper.slug);
    const rs = await Promise.all([
      act(id, { action: 'save', answers: { [s.qa.id]: 1 } }),
      act(id, { action: 'save', answers: { [s.qc.id]: 'text' } }),
    ]);
    expect(rs.map((r) => r.status)).toEqual([200, 200]);
    expect((await prisma.paperAttempt.findUniqueOrThrow({ where: { id } })).answers).toEqual({ [s.qa.id]: 1, [s.qc.id]: 'text' });
  });

  it('allows 10 new attempts an hour, answers 429 to the 11th, and does not count a resume', async () => {
    const s = await seed();
    const old = new Date(Date.now() - 2 * 60 * 60_000);
    await prisma.paperAttempt.createMany({
      data: Array.from({ length: 9 }, () => ({
        userId: s.user.id, paperId: s.paper.id, status: 'GRADED' as const, startedAt: new Date(Date.now() - 600_000), deadlineAt: old,
      })),
    });
    const tenth = await startId(s.paper.slug);
    expect(await startId(s.paper.slug)).toBe(tenth);
    expect((await start(s.paper.slug)).status).toBe(200);
    await act(tenth, { action: 'submit' });
    expect((await start(s.paper.slug)).status).toBe(429);
  });
});

describe('paper seed failure', () => {
  it('writes nothing for a paper with an unknown topic', async () => {
    const s = await seed();
    const bad: SeedPaper = {
      slug: 'half', subject: s.tree.slug, title: 'Half', minutes: 60,
      questions: [
        { kind: 'CHOICE', topic: 'first', prompt: 'P', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: 'E', marks: 1 },
        { kind: 'CHOICE', topic: 'nope', prompt: 'P', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: 'E', marks: 1 },
      ],
    };
    await expect(seedPapers(prisma, [bad])).rejects.toThrow(/unknown topic/);
    expect(await prisma.paper.count({ where: { slug: 'half' } })).toBe(0);
  });
});
