import { beforeEach, describe, expect, it } from 'vitest';
import type { User } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { GET as getTrees, POST as postTrees } from './[slug]/content/trees/route';
import { GET as getPapers, POST as postPapers } from './[slug]/content/papers/route';
import { DELETE as delPaper, GET as getPaper, PUT as putPaper } from './[slug]/content/papers/[id]/route';
import { createSkillTree, createUser } from '@/test/db/helpers';
import { addMember, addPending, createCollege } from '@/test/db/college-members';
import { signInAs, signOut } from '@/test/db/session';
import { readableTrees } from '@/lib/skills/access';
import { searchRecruits } from '@/lib/careers/recruit';
import { readPublicReport } from '@/lib/careers/report';
import { listSubjects } from '@/lib/subjects/service';
import { listPapers } from '@/lib/papers/read';

type Slugs = { slug: string; id?: string };
const call = async <P extends Slugs>(h: (r: Request, c: { params: Promise<P> }) => Response | Promise<Response>, s: P, method: string, body?: unknown) =>
  h(
    new Request('http://localhost/x', {
      method,
      headers: { 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
    { params: Promise.resolve(s) }
  );
const status = async (p: Promise<Response>) => (await p).status;
const json = async (p: Promise<Response>) => (await p).json();

let n = 0;
async function world() {
  const a = await createCollege(`a${Date.now()}.edu`);
  const b = await createCollege(`b${Date.now()}.edu`);
  const teacherA = await addMember(a.id, 'TEACHER');
  const adminA = await addMember(a.id, 'COLLEGE_ADMIN');
  const studentA = await addMember(a.id, 'STUDENT');
  const pendingA = await addPending(a.id);
  const teacherB = await addMember(b.id, 'TEACHER');
  const studentB = await addMember(b.id, 'STUDENT');
  return { a, b, teacherA, adminA, studentA, pendingA, teacherB, studentB };
}

/** A tree with a branch and two nodes, owned by the platform or by a college. */
async function tree(collegeId?: string, over: { kind?: 'SUBJECT'; published?: boolean } = {}) {
  const made = await createSkillTree({ published: over.published });
  await prisma.skillTree.update({
    where: { id: made.tree.id },
    data: { ...(over.kind && { kind: over.kind }), ...(collegeId && { ownerType: 'COLLEGE', collegeId }) },
  });
  const branch = await prisma.skillBranch.findFirstOrThrow({ where: { treeId: made.tree.id } });
  return { ...made, branch };
}

/** One change per request: send them in order and answer with the last response. */
async function many(s: Slugs, ops: unknown[]) {
  let res!: Response;
  for (const op of ops) {
    res = await call(postTrees, s, 'POST', op);
    if (res.status !== 200) return res;
  }
  return res;
}

const node = (treeId: string, extra = {}) => ({
  treeId,
  slug: `n${++n}`,
  name: 'Limits',
  description: 'What a limit is',
  whyNow: null,
  branchId: null,
  difficulty: 'beginner',
  estimatedHours: 2,
  topics: [],
  ...extra,
});
const paperBody = (treeSlug: string, extra = {}) => ({
  slug: `paper-${++n}-${Date.now()}`,
  treeSlug,
  title: 'End sem',
  source: 'NORTH_PRACTICE',
  minutes: 60,
  ...extra,
});
const questions = (skillId?: string) => [
  { kind: 'CHOICE', prompt: 'Pick one', options: ['a', 'b'], answerIndex: 0, marks: 1, ...(skillId && { skillId }) },
];

let w: Awaited<ReturnType<typeof world>>;
beforeEach(async () => {
  w = await world();
});

describe('a teacher builds a tree', () => {
  it('creates, edits and publishes it, and numbers sent by staff are ignored', async () => {
    signInAs(w.teacherA);
    const s = { slug: w.a.slug };
    const res = await call(postTrees, s, 'POST', {
      action: 'create',
      tree: { slug: `limits-${Date.now()}`, name: 'Calculus', description: 'Limits and more', category: 'Maths' },
    });
    expect(res.status).toBe(201);
    const { tree: made } = await res.json();
    expect(made.published).toBe(false);
    expect(made.slug).toMatch(new RegExp(`^${w.a.slug}-limits-`));
    expect(made.kind).toBe('subject');
    const row = await prisma.skillTree.findUniqueOrThrow({ where: { id: made.id } });
    expect([row.ownerType, row.collegeId, row.category]).toEqual(['COLLEGE', w.a.id, 'Maths']);

    expect(await status(call(postTrees, s, 'POST', { op: 'tree.update', id: made.id, data: { published: true } }))).toBe(409);

    const ops1 = [
      { op: 'branch.create', data: { treeId: made.id, slug: 'core', name: 'Core', description: 'Core' } },
      { op: 'node.create', data: node(made.id, { xp: 9999, passPercent: 1 }) },
      { op: 'node.create', data: node(made.id, { xp: 9999 }) },
    ];
    expect(await status(many(s, ops1))).toBe(200);
    const [first, second] = await prisma.skillNode.findMany({ where: { treeId: made.id }, orderBy: { sortOrder: 'asc' } });
    expect([first.xp, first.passPercent]).toEqual([0, 70]);
    const ops2 = [
      { op: 'node.update', id: first.id, data: { name: 'Renamed', xp: 5000, passPercent: 3 } },
      { op: 'node.setPrerequisites', id: second.id, prerequisiteIds: [first.id] },
      { op: 'tree.update', id: made.id, data: { published: true } },
    ];
    const { trees } = await json(many(s, ops2));
    expect(trees).toHaveLength(1);
    const after = await prisma.skillNode.findUniqueOrThrow({ where: { id: first.id } });
    expect([after.name, after.xp, after.passPercent]).toEqual(['Renamed', 0, 70]);

    // Members of the college read the published tree; other colleges and the signed-out do not.
    const readable = async (u: User | null) =>
      (await prisma.skillTree.findMany({ where: { id: made.id, ...(await readableTrees(u?.id ?? null)) } })).length;
    expect(await readable(w.studentA)).toBe(1);
    expect(await readable(w.studentB)).toBe(0);
    expect(await readable(w.pendingA)).toBe(0);
    expect(await readable(null)).toBe(0);
  });

  it('namespaces slugs by college, so a clash is only ever with its own content', async () => {
    const platform = await tree();
    const create = (c: { slug: string }, slug: string) =>
      call(postTrees, { slug: c.slug }, 'POST', { action: 'create', tree: { slug, name: 'T', description: 'D', category: 'C' } });
    signInAs(w.teacherA);
    const mine = await create(w.a, 'algebra');
    expect(mine.status).toBe(201);
    expect((await mine.json()).tree.slug).toBe(`${w.a.slug}-algebra`);
    expect((await create(w.a, 'algebra')).status).toBe(409);
    // The platform's slug is not reachable by typing it.
    const taken = await create(w.a, platform.tree.slug);
    expect(taken.status).toBe(201);
    expect((await taken.json()).tree.slug).not.toBe(platform.tree.slug);
    signInAs(w.teacherB);
    expect((await create(w.b, 'algebra')).status).toBe(201);
    signInAs(w.teacherA);
    expect((await create(w.a, 'x'.repeat(64))).status).toBe(400);
  });

  it('refuses a 41st tree', async () => {
    signInAs(w.adminA);
    await prisma.skillTree.createMany({
      data: Array.from({ length: 40 }, (_, i) => ({
        slug: `bulk-${i}-${Date.now()}`, name: 'T', description: 'D', category: 'C', ownerType: 'COLLEGE' as const, collegeId: w.a.id,
      })),
    });
    const res = await call(postTrees, { slug: w.a.slug }, 'POST', { action: 'create', tree: { slug: 'one-too-many', name: 'T', description: 'D', category: 'C' } });
    expect(res.status).toBe(409);
  });

  it('tree.update cannot change slug, kind, owner or college', async () => {
    signInAs(w.teacherA);
    const own = await tree(w.a.id);
    const before = await prisma.skillTree.findUniqueOrThrow({ where: { id: own.tree.id } });
    const res = await call(postTrees, { slug: w.a.slug }, 'POST', {
      op: 'tree.update', id: own.tree.id,
      data: { name: 'New name', slug: 'stolen', kind: 'SUBJECT', ownerType: 'PLATFORM', collegeId: w.b.id },
    });
    expect(res.status).toBe(200);
    const after = await prisma.skillTree.findUniqueOrThrow({ where: { id: own.tree.id } });
    expect([after.name, after.slug, after.kind, after.ownerType, after.collegeId]).toEqual(['New name', before.slug, before.kind, 'COLLEGE', w.a.id]);
  });

  it('a platform admin passes', async () => {
    signInAs(await createUser('ADMIN'));
    expect(await status(call(getTrees, { slug: w.a.slug }, 'GET'))).toBe(200);
  });

  it('hides a college that is not approved from outsiders, and closes it to its own staff', async () => {
    const get = (slug = w.a.slug) => status(call(getTrees, { slug }, 'GET'));
    await prisma.college.update({ where: { id: w.a.id }, data: { status: 'PENDING' } });
    signInAs(w.teacherA);
    expect(await get()).toBe(403);
    for (const outsider of [w.studentA, w.teacherB, w.studentB]) {
      signInAs(outsider);
      expect(await get()).toBe(404);
    }
    signOut();
    expect(await get()).toBe(401);
    expect(await get('no-such-college')).toBe(401);
    signInAs(w.teacherA);
    expect(await get('no-such-college')).toBe(404);
    await prisma.college.update({ where: { id: w.a.id }, data: { status: 'APPROVED' } });
    expect(await get()).toBe(200);
    signInAs(w.teacherB);
    expect(await get()).toBe(403);
  });
});

describe('who is refused', () => {
  it('students, pending staff, staff of another college and the signed-out, on every route', async () => {
    const paper = await prisma.paper.create({
      data: { slug: `pp-${Date.now()}`, treeId: (await tree()).tree.id, collegeId: w.a.id, title: 'P', minutes: 5 },
    });
    const s = { slug: w.a.slug, id: paper.id };
    const hits = () => [
      call(getTrees, s, 'GET'),
      call(postTrees, s, 'POST', { op: 'node.retire', id: 'x', retired: true }),
      call(getPapers, s, 'GET'),
      call(postPapers, s, 'POST', paperBody('x')),
      call(getPaper, s, 'GET'),
      call(putPaper, s, 'PUT', { title: 'x' }),
      call(delPaper, s, 'DELETE'),
    ];
    for (const [who, want] of [[w.studentA, 403], [w.pendingA, 403], [w.teacherB, 403], [w.studentB, 403], [null, 401]] as const) {
      if (who) signInAs(who);
      else signOut();
      for (const p of hits()) expect(await status(p)).toBe(want);
    }
    expect(await prisma.paper.count()).toBe(1);
  });
});

describe('a teacher cannot reach a tree that is not the college own', () => {
  it('answers 404 on every op, for a platform tree and another college tree', async () => {
    signInAs(w.teacherA);
    const s = { slug: w.a.slug };
    for (const foreign of [await tree(), await tree(w.b.id)]) {
      const ops = [
        { op: 'tree.update', id: foreign.tree.id, data: { published: false, name: 'Hijacked' } },
        { op: 'branch.create', data: { treeId: foreign.tree.id, slug: 'x', name: 'X', description: 'X' } },
        { op: 'branch.update', id: foreign.branch.id, data: { name: 'Hijacked' } },
        { op: 'node.create', data: node(foreign.tree.id) },
        { op: 'node.update', id: foreign.first.id, data: { name: 'Hijacked' } },
        { op: 'node.retire', id: foreign.first.id, retired: true },
        { op: 'node.setPrerequisites', id: foreign.third.id, prerequisiteIds: [] },
      ];
      for (const op of ops) expect(await status(call(postTrees, s, 'POST', op)), op.op).toBe(404);
      const row = await prisma.skillTree.findUniqueOrThrow({ where: { id: foreign.tree.id }, include: { nodes: true, branches: true } });
      expect([row.published, row.name, row.nodes.length, row.branches.length]).toEqual([true, foreign.tree.name, 3, 1]);
      expect(row.nodes.every((x) => x.retiredAt === null && x.name !== 'Hijacked')).toBe(true);
      expect(await prisma.skillPrerequisite.count({ where: { skillId: foreign.third.id } })).toBe(1);
    }
  });

  it('keeps prerequisites and branches inside the tree, and refuses lesson ops', async () => {
    signInAs(w.teacherA);
    const s = { slug: w.a.slug };
    const own = await tree(w.a.id);
    const foreign = await tree(w.b.id);
    const prereq = { op: 'node.setPrerequisites', id: own.first.id, prerequisiteIds: [foreign.first.id] };
    expect(await status(call(postTrees, s, 'POST', prereq))).toBe(400);
    expect(await prisma.skillPrerequisite.count({ where: { skillId: own.first.id } })).toBe(0);
    const branch = { op: 'node.update', id: own.first.id, data: { branchId: foreign.branch.id } };
    expect(await status(call(postTrees, s, 'POST', branch))).toBe(400);
    for (const op of [
      { op: 'lesson.create', data: {} },
      { op: 'lesson.delete', id: own.first.content[0].id },
      { op: 'tree.delete', id: own.tree.id },
    ]) expect(await status(call(postTrees, s, 'POST', op))).toBe(403);
    expect(await prisma.learningContent.count({ where: { skillId: own.first.id } })).toBe(2);
    expect(await status(call(postTrees, s, 'POST', { op: 'node.retire', id: own.first.id, retired: true }))).toBe(200);
  });

  it('the migration CHECK rejects a college tree with no college, and a platform tree with one', async () => {
    const data = { name: 'T', description: 'D', category: 'C' };
    await expect(prisma.skillTree.create({ data: { ...data, slug: 'c1', ownerType: 'COLLEGE' } })).rejects.toThrow();
    await expect(prisma.skillTree.create({ data: { ...data, slug: 'c2', collegeId: w.a.id } })).rejects.toThrow();
  });
});

describe('college papers', () => {
  it('forces COLLEGE_EXAM, stamps the college, and takes platform or own published subjects only', async () => {
    signInAs(w.teacherA);
    const s = { slug: w.a.slug };
    const platform = await tree(undefined, { kind: 'SUBJECT' });
    const own = await tree(w.a.id, { kind: 'SUBJECT' });
    const other = await tree(w.b.id, { kind: 'SUBJECT' });
    const draft = await tree(w.a.id, { kind: 'SUBJECT', published: false });
    for (const t of [platform, own]) {
      const res = await call(postPapers, s, 'POST', paperBody(t.tree.slug));
      expect(res.status).toBe(201);
      const { paper } = await res.json();
      expect([paper.source, paper.collegeId, paper.published]).toEqual(['COLLEGE_EXAM', w.a.id, false]);
      expect(paper.slug.startsWith(`${w.a.slug}-`)).toBe(true);
    }
    for (const t of [other, draft]) expect(await status(call(postPapers, s, 'POST', paperBody(t.tree.slug)))).toBe(404);
    expect(await status(call(postPapers, s, 'POST', paperBody((await tree()).tree.slug)))).toBe(404);

    const { papers } = await json(call(getPapers, s, 'GET'));
    expect(papers).toHaveLength(2);
    const id = papers[0].id;
    const put = (skillId?: string, extra = {}) =>
      call(putPaper, { ...s, id }, 'PUT', { title: 'T', source: 'NORTH_PRACTICE', minutes: 30, published: true, questions: questions(skillId), ...extra });
    const ok = await put();
    expect(ok.status).toBe(200);
    expect((await ok.json()).paper.source).toBe('COLLEGE_EXAM');
    const treeId = (await prisma.paper.findUniqueOrThrow({ where: { id } })).treeId;
    const foreignNode = [platform, own].find((t) => t.tree.id !== treeId)!.first;
    expect(await status(put(foreignNode.id))).toBe(400);
  });

  it('is 404 on read, change and delete for a platform paper and another college paper', async () => {
    signInAs(w.teacherA);
    const t = await tree(undefined, { kind: 'SUBJECT' });
    const mine = { slug: w.a.slug };
    for (const collegeId of [null, w.b.id]) {
      const p = await prisma.paper.create({ data: { slug: `x-${n++}-${Date.now()}`, treeId: t.tree.id, collegeId, title: 'P', minutes: 5 } });
      const s = { ...mine, id: p.id };
      const body = { title: 'Hijacked', source: 'COLLEGE_EXAM', minutes: 5, published: false, questions: [] };
      expect(await status(call(getPaper, s, 'GET'))).toBe(404);
      expect(await status(call(putPaper, s, 'PUT', body))).toBe(404);
      expect(await status(call(delPaper, s, 'DELETE'))).toBe(404);
      expect((await prisma.paper.findUniqueOrThrow({ where: { id: p.id } })).title).toBe('P');
    }
    const { papers } = await json(call(getPapers, mine, 'GET'));
    expect(papers).toHaveLength(0);
  });

  it('keeps at most 200 papers per college', async () => {
    signInAs(w.teacherA);
    const t = await tree(w.a.id, { kind: 'SUBJECT' });
    await prisma.paper.createMany({
      data: Array.from({ length: 200 }, (_, i) => ({ slug: `cap-${i}-${Date.now()}`, treeId: t.tree.id, collegeId: w.a.id, title: 'P', minutes: 5 })),
    });
    expect(await status(call(postPapers, { slug: w.a.slug }, 'POST', paperBody(t.tree.slug)))).toBe(409);
  });
});

describe('college content stays out of public views', () => {
  it('a node passed in a college tree is not in the recruiter search or the public report', async () => {
    const learner = await createUser();
    await prisma.userProfile.create({ data: { userId: learner.id, username: 'learner1', publicProfile: true, recruiterVisible: true } });
    const pass = async (skillId: string) => {
      const a = await prisma.assessment.create({ data: { type: 'SKILL', title: 'T', description: 'D', skillId, difficulty: 'BEGINNER' } });
      await prisma.assessmentResult.create({ data: { userId: learner.id, assessmentId: a.id, score: 9, maxScore: 10, timeSpent: 1, passed: true } });
    };
    const platform = await tree();
    const college = await tree(w.a.id);
    await prisma.skillNode.update({ where: { id: college.first.id }, data: { name: 'College only' } });
    await pass(platform.first.id);
    await pass(college.first.id);

    const found = await searchRecruits({ page: 0 });
    expect(found.results[0].skills.map((x) => x.slug)).toEqual([platform.first.slug]);
    expect(found.skills.map((x) => x.name)).not.toContain('College only');
    expect((await searchRecruits({ page: 0, skill: 'first' })).results).toHaveLength(1);
    const report = await readPublicReport('learner1');
    expect(report?.skills.map((x) => x.slug)).toEqual([platform.first.slug]);
  });
});

describe('unpublished and published college content, as students see it', () => {
  it('shows a published subject and paper to the college only', async () => {
    const made = async (published: boolean) => {
      const t = await tree(w.a.id, { kind: 'SUBJECT', published });
      const paper = await prisma.paper.create({
        data: {
          slug: `v-${n++}-${Date.now()}`, treeId: t.tree.id, collegeId: w.a.id, title: 'P', minutes: 5, published,
          questions: { create: { position: 0, kind: 'CHOICE', prompt: 'Q', options: ['a', 'b'], answerIndex: 0 } },
        },
      });
      return { t, paper };
    };
    const hidden = await made(false);
    const shown = await made(true);
    const noCollege = await createUser();
    const subjects = async (u: User) => (await listSubjects(u.id)).map((x) => x.slug);
    const papers = async (u: User, slug: string) => {
      try {
        return (await listPapers(u.id, slug)).map((p) => p.slug);
      } catch {
        return [];
      }
    };
    expect(await subjects(w.studentA)).toEqual(expect.arrayContaining([shown.t.tree.slug]));
    expect(await subjects(w.studentA)).not.toContain(hidden.t.tree.slug);
    for (const u of [w.studentB, noCollege]) {
      const seen = await subjects(u);
      expect(seen).not.toContain(shown.t.tree.slug);
      expect(seen).not.toContain(hidden.t.tree.slug);
      expect(await papers(u, shown.t.tree.slug)).toEqual([]);
    }
    expect(await papers(w.studentA, shown.t.tree.slug)).toEqual([shown.paper.slug]);
    expect(await papers(w.studentA, hidden.t.tree.slug)).toEqual([]);
    // An unpublished paper on a published tree is hidden too.
    await prisma.paper.update({ where: { id: shown.paper.id }, data: { published: false } });
    expect(await papers(w.studentA, shown.t.tree.slug)).toEqual([]);
  });
});
