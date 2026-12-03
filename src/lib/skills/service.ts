import type { ContentType, Difficulty, Prisma, TreeKind } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { applyActivity, ensureProfile } from '@/lib/progress/service';
import {
  computeStandings,
  computeTiers,
  type GraphNode,
  type LearnerFacts,
  type NodeStanding,
} from '@/lib/skills/state';
import type {
  LessonType,
  SkillBranchDTO,
  SkillDifficulty,
  SkillExercise,
  SkillNodeDetail,
  SkillNodeRef,
  SkillNodeSummary,
  SkillTreeDTO,
  TreeKindName,
} from '@/lib/skills/types';

/**
 * Reads and writes for the skill tree.
 *
 * Node state is never stored and never accepted from a client. It is worked
 * out here, on every read, from three recorded facts: which lessons a learner
 * has finished, which nodes they have started, and which they have completed.
 */

/** XP for finishing one lesson of a node. Taken back if the lesson is un-ticked. */
export const LESSON_XP = 10;

const DIFFICULTY: Record<Difficulty, SkillDifficulty> = {
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
};

const LESSON_TYPE: Record<ContentType, LessonType> = {
  ARTICLE: 'article',
  VIDEO: 'video',
  RESOURCE: 'resource',
  NOTE: 'note',
};

const KIND: Record<TreeKind, TreeKindName> = { SKILL: 'skill', SUBJECT: 'subject' };

/** `SkillNode.exercise` is JSON, so it is checked before it is trusted. */
const exerciseSchema = z.object({
  title: z.string(),
  brief: z.string(),
  bullets: z.array(z.string()),
  starterCode: z.array(z.object({ filename: z.string(), content: z.string() })).optional(),
  englishPromptHint: z.string().optional(),
});

function parseExercise(value: Prisma.JsonValue | null): SkillExercise | null {
  const parsed = exerciseSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

const ACTIVE = { retiredAt: null } as const;

const nodeSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  branchId: true,
  difficulty: true,
  estimatedHours: true,
  xp: true,
  sortOrder: true,
  prerequisites: { select: { prerequisiteId: true } },
  content: { select: { id: true } },
} satisfies Prisma.SkillNodeSelect;

type NodeRow = Prisma.SkillNodeGetPayload<{ select: typeof nodeSelect }>;

const toGraph = (node: NodeRow): GraphNode => ({
  id: node.id,
  prerequisiteIds: node.prerequisites.map((p) => p.prerequisiteId),
  lessonIds: node.content.map((c) => c.id),
});

/** What the database has recorded about one learner, for these nodes. */
async function readFacts(userId: string, nodeIds: string[]): Promise<LearnerFacts> {
  const [lessons, progress] = await Promise.all([
    prisma.userContentProgress.findMany({
      where: { userId, content: { skillId: { in: nodeIds } } },
      select: { contentId: true },
    }),
    prisma.userSkillProgress.findMany({
      where: { userId, skillId: { in: nodeIds } },
      select: { skillId: true, startedAt: true, completedAt: true },
    }),
  ]);
  return {
    completedLessonIds: new Set(lessons.map((l) => l.contentId)),
    startedNodeIds: new Set(progress.filter((p) => p.startedAt).map((p) => p.skillId)),
    doneNodeIds: new Set(progress.filter((p) => p.completedAt).map((p) => p.skillId)),
  };
}

function summarise(
  node: NodeRow,
  standing: NodeStanding,
  tier: number,
  active: ReadonlySet<string>
): SkillNodeSummary {
  return {
    id: node.id,
    slug: node.slug,
    name: node.name,
    description: node.description,
    branchId: node.branchId,
    difficulty: DIFFICULTY[node.difficulty],
    estimatedHours: node.estimatedHours,
    xp: node.xp,
    tier,
    prerequisiteIds: node.prerequisites.map((p) => p.prerequisiteId).filter((id) => active.has(id)),
    state: standing.state,
    cleared: standing.cleared,
    lessonsDone: standing.lessonsDone,
    lessonsTotal: standing.lessonsTotal,
  };
}

/** A tree's nodes with this learner's standing on each. */
async function standingsFor(userId: string, treeId: string) {
  const rows = await prisma.skillNode.findMany({
    where: { treeId, ...ACTIVE },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: nodeSelect,
  });
  const graph = rows.map(toGraph);
  const facts = await readFacts(
    userId,
    rows.map((r) => r.id)
  );
  const standings = computeStandings(graph, facts);
  const tiers = computeTiers(graph);
  const active = new Set(rows.map((r) => r.id));
  const summaries = rows.map((r) =>
    summarise(r, standings.get(r.id)!, tiers.get(r.id) ?? 0, active)
  );
  return { summaries, byId: new Map(summaries.map((s) => [s.id, s])) };
}

export async function readTrees(userId: string, kind?: TreeKind): Promise<SkillTreeDTO[]> {
  const trees = await prisma.skillTree.findMany({
    where: { published: true, ...(kind ? { kind } : {}) },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      kind: true,
      branches: {
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        select: { id: true, slug: true, name: true, description: true },
      },
    },
  });

  return Promise.all(
    trees.map(async (tree) => {
      const { summaries } = await standingsFor(userId, tree.id);
      return {
        id: tree.id,
        slug: tree.slug,
        name: tree.name,
        description: tree.description,
        kind: KIND[tree.kind],
        branches: tree.branches,
        nodes: summaries,
        totals: {
          nodes: summaries.length,
          done: summaries.filter((n) => n.state === 'done').length,
          cleared: summaries.filter((n) => n.cleared).length,
        },
      };
    })
  );
}

/**
 * Find a node by its id or by its slug. Slugs repeat across trees, so a slug
 * can be narrowed with the tree's slug; without one, the first tree wins.
 */
async function findNode(ref: string, treeSlug?: string) {
  const visible = { ...ACTIVE, tree: { published: true } };
  const byId = await prisma.skillNode.findFirst({
    where: { id: ref, ...visible },
    select: { id: true, treeId: true },
  });
  if (byId) return byId;
  return prisma.skillNode.findFirst({
    where: {
      slug: ref,
      ...ACTIVE,
      tree: { published: true, ...(treeSlug ? { slug: treeSlug } : {}) },
    },
    orderBy: [{ tree: { sortOrder: 'asc' } }, { id: 'asc' }],
    select: { id: true, treeId: true },
  });
}

export async function readNode(
  userId: string,
  ref: string,
  treeSlug?: string
): Promise<SkillNodeDetail> {
  const found = await findNode(ref, treeSlug);
  if (!found) throw notFound('Skill not found');

  const [node, { byId }, done] = await Promise.all([
    prisma.skillNode.findUniqueOrThrow({
      where: { id: found.id },
      select: {
        whyNow: true,
        topics: true,
        passPercent: true,
        exercise: true,
        tree: { select: { id: true, slug: true, name: true } },
        branch: { select: { id: true, slug: true, name: true, description: true } },
        content: {
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            title: true,
            type: true,
            url: true,
            body: true,
            source: true,
            minutes: true,
          },
        },
        courses: {
          orderBy: { sortOrder: 'asc' },
          select: { course: { select: { id: true, title: true, code: true } } },
        },
        dependents: { select: { skillId: true } },
      },
    }),
    standingsFor(userId, found.treeId),
    prisma.userContentProgress.findMany({
      where: { userId, content: { skillId: found.id } },
      select: { contentId: true },
    }),
  ]);

  const summary = byId.get(found.id)!;
  const completed = new Set(done.map((d) => d.contentId));
  const toRef = (id: string): SkillNodeRef | null => {
    const other = byId.get(id);
    return other
      ? { id, slug: other.slug, name: other.name, state: other.state, cleared: other.cleared }
      : null;
  };
  const refs = (ids: string[]) => ids.map(toRef).filter((r): r is SkillNodeRef => r !== null);
  const branch: SkillBranchDTO | null = node.branch;

  return {
    ...summary,
    tree: node.tree,
    branch,
    whyNow: node.whyNow,
    topics: node.topics,
    passPercent: node.passPercent,
    exercise: parseExercise(node.exercise),
    lessons: node.content.map((c) => ({
      id: c.id,
      title: c.title,
      type: LESSON_TYPE[c.type],
      url: c.url,
      body: c.body,
      source: c.source,
      minutes: c.minutes,
      completed: completed.has(c.id),
    })),
    courses: node.courses.map((c) => c.course),
    prerequisites: refs(summary.prerequisiteIds),
    dependents: refs(node.dependents.map((d) => d.skillId)),
  };
}

/** The node, or a 404, or a 409 while its prerequisites are still in the way. */
async function requireUnlocked(userId: string, ref: string, treeSlug?: string) {
  const found = await findNode(ref, treeSlug);
  if (!found) throw notFound('Skill not found');
  const { byId } = await standingsFor(userId, found.treeId);
  if (byId.get(found.id)!.state === 'locked') {
    throw conflict('Finish the skills this one depends on first.');
  }
  return found;
}

/** Record that the learner has begun a node. Repeating it changes nothing. */
async function markStarted(tx: Prisma.TransactionClient, userId: string, skillId: string) {
  const now = new Date();
  const existing = await tx.userSkillProgress.findUnique({
    where: { userId_skillId: { userId, skillId } },
    select: { startedAt: true },
  });
  if (existing?.startedAt) {
    await tx.userSkillProgress.update({
      where: { userId_skillId: { userId, skillId } },
      data: { lastPracticedAt: now },
    });
    return;
  }
  await tx.userSkillProgress.upsert({
    where: { userId_skillId: { userId, skillId } },
    update: { status: 'IN_PROGRESS', startedAt: now, lastPracticedAt: now },
    create: { userId, skillId, status: 'IN_PROGRESS', startedAt: now, lastPracticedAt: now },
  });
}

export async function startNode(userId: string, ref: string, treeSlug?: string): Promise<string> {
  const node = await requireUnlocked(userId, ref, treeSlug);
  await prisma.$transaction((tx) => markStarted(tx, userId, node.id));
  return node.id;
}

/**
 * Tick or un-tick one lesson. The caller says which state it wants rather than
 * "toggle", so a repeated or retried request cannot pay twice.
 */
export async function setLesson(
  userId: string,
  ref: string,
  contentId: string,
  done: boolean,
  treeSlug?: string
): Promise<string> {
  const node = await requireUnlocked(userId, ref, treeSlug);
  const lesson = await prisma.learningContent.findFirst({
    where: { id: contentId, skillId: node.id },
    select: { id: true },
  });
  if (!lesson) throw notFound('Lesson not found');

  await prisma.$transaction(async (tx) => {
    await ensureProfile(tx, userId);
    const details = { skillId: node.id, contentId: lesson.id };

    if (done) {
      // The unique index decides who wins a race, so XP is paid at most once.
      const created = await tx.userContentProgress.createMany({
        data: [{ userId, contentId: lesson.id }],
        skipDuplicates: true,
      });
      if (created.count === 0) return;
      await markStarted(tx, userId, node.id);
      await applyActivity(tx, userId, { action: 'lesson.completed', xp: LESSON_XP, details });
      return;
    }

    const removed = await tx.userContentProgress.deleteMany({
      where: { userId, contentId: lesson.id },
    });
    if (removed.count === 0) return;
    await applyActivity(tx, userId, { action: 'lesson.uncompleted', xp: -LESSON_XP, details });
  });

  return node.id;
}
