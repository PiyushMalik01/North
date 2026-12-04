import type { ContentType, Difficulty, Prisma, TreeKind } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { PUBLIC_TREE, readableTrees, readableTreesOf } from '@/lib/skills/access';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import { applyActivity, ensureProfile, lockUser } from '@/lib/progress/service';
import {
  computeStandings,
  computeTiers,
  type GraphNode,
  NO_FACTS,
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
const LESSON_XP = 10;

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
});

function parseExercise(value: Prisma.JsonValue | null): SkillExercise | null {
  const parsed = exerciseSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** The shared client, or the transaction a write is running in. */
type Db = Prisma.TransactionClient | typeof prisma;

const ACTIVE = { retiredAt: null } as const;
/** Students never see a draft lesson, and it never counts toward a node. */
const PUBLISHED = { status: 'PUBLISHED' } as const;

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
  content: { where: PUBLISHED, select: { id: true } },
} satisfies Prisma.SkillNodeSelect;

type NodeRow = Prisma.SkillNodeGetPayload<{ select: typeof nodeSelect }>;

const toGraph = (node: NodeRow): GraphNode => ({
  id: node.id,
  prerequisiteIds: node.prerequisites.map((p) => p.prerequisiteId),
  lessonIds: node.content.map((c) => c.id),
});

/** Per-node extras beside `LearnerFacts`: the date claimed, and the echo state (dim, last recall). */
interface Extras {
  claimed: ReadonlyMap<string, SkillDifficulty>;
  recall: ReadonlyMap<string, { dimmed: boolean; lastRecalledAt: string | null }>;
}

/** What the database has recorded about one learner, for these nodes. */
async function readFacts(
  db: Db,
  userId: string | null,
  nodeIds: string[]
): Promise<LearnerFacts & Extras> {
  // A signed-out visitor has no facts: the tree reads as untouched.
  if (!userId) return { ...NO_FACTS, claimed: new Map(), recall: new Map() };
  const [lessons, progress, memories] = await Promise.all([
    db.userContentProgress.findMany({
      where: { userId, content: { skillId: { in: nodeIds } } },
      select: { contentId: true },
    }),
    db.userSkillProgress.findMany({
      where: { userId, skillId: { in: nodeIds } },
      select: { skillId: true, startedAt: true, completedAt: true, placedAt: true, claimedLevel: true },
    }),
    // One read for the whole tree; a dim node is shown as dim, its status is not touched.
    db.nodeMemory.findMany({
      where: { userId, skillId: { in: nodeIds } },
      select: { skillId: true, dimmedAt: true, lastRecalledAt: true },
    }),
  ]);
  return {
    completedLessonIds: new Set(lessons.map((l) => l.contentId)),
    startedNodeIds: new Set(progress.filter((p) => p.startedAt).map((p) => p.skillId)),
    doneNodeIds: new Set(progress.filter((p) => p.completedAt).map((p) => p.skillId)),
    placedNodeIds: new Set(progress.filter((p) => p.placedAt).map((p) => p.skillId)),
    claimed: new Map(
      progress.flatMap((p) => (p.claimedLevel ? [[p.skillId, DIFFICULTY[p.claimedLevel]] as const] : []))
    ),
    recall: new Map(
      memories.map((m) => [
        m.skillId,
        { dimmed: m.dimmedAt !== null, lastRecalledAt: m.lastRecalledAt?.toISOString() ?? null },
      ])
    ),
  };
}

function summarise(
  node: NodeRow,
  standing: NodeStanding,
  tier: number,
  active: ReadonlySet<string>,
  facts: LearnerFacts & Extras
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
    placed: facts.placedNodeIds?.has(node.id) ?? false,
    claimedLevel: facts.claimed.get(node.id) ?? null,
    dimmed: facts.recall.get(node.id)?.dimmed ?? false,
    lastRecalledAt: facts.recall.get(node.id)?.lastRecalledAt ?? null,
  };
}

/**
 * The nodes of these trees, grouped by tree, with this learner's standing on
 * each. Three queries however many trees are asked for.
 */
export async function standingsFor(db: Db, userId: string | null, treeIds: string[]) {
  const rows = await db.skillNode.findMany({
    where: { treeId: { in: treeIds }, ...ACTIVE },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    select: { ...nodeSelect, treeId: true },
  });
  const facts = await readFacts(
    db,
    userId,
    rows.map((r) => r.id)
  );

  const byTree = new Map<string, SkillNodeSummary[]>();
  const byId = new Map<string, SkillNodeSummary>();
  for (const treeId of treeIds) {
    // Standing is worked out one tree at a time: a prerequisite only gates
    // nodes of its own tree.
    const own = rows.filter((r) => r.treeId === treeId);
    const graph = own.map(toGraph);
    const standings = computeStandings(graph, facts);
    const tiers = computeTiers(graph);
    const active = new Set(own.map((r) => r.id));
    const summaries = own.map((r) =>
      summarise(r, standings.get(r.id)!, tiers.get(r.id) ?? 0, active, facts)
    );
    byTree.set(treeId, summaries);
    for (const summary of summaries) byId.set(summary.id, summary);
  }
  return { byTree, byId };
}

/** Enough for any catalogue North will hold; stops the read being unbounded. */
const MAX_TREES = 100;

/** The learner's nodes that are not locked (open, in progress or done), on trees they may read. */
export async function readOpenNodes(
  userId: string,
  kind: TreeKind = 'SKILL'
): Promise<{ id: string; slug: string; treeSlug: string }[]> {
  const trees = await prisma.skillTree.findMany({
    where: await readableTreesOf(userId, kind),
    take: MAX_TREES,
    select: { id: true, slug: true },
  });
  const { byTree } = await standingsFor(
    prisma,
    userId,
    trees.map((t) => t.id)
  );
  return trees.flatMap((t) =>
    (byTree.get(t.id) ?? [])
      .filter((n) => n.state !== 'locked')
      .map((n) => ({ id: n.id, slug: n.slug, treeSlug: t.slug }))
  );
}

/** The trees of one kind the learner may read, with their standing on every node. */
export async function readTrees(userId: string, kind: TreeKind = 'SKILL'): Promise<SkillTreeDTO[]> {
  const trees = await prisma.skillTree.findMany({
    where: await readableTreesOf(userId, kind),
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    take: MAX_TREES,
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

  const { byTree } = await standingsFor(
    prisma,
    userId,
    trees.map((t) => t.id)
  );

  return trees.map((tree) => {
    const summaries = byTree.get(tree.id) ?? [];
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
  });
}

/**
 * Find a live node by its id, or by its slug inside one tree, on a tree the
 * viewer may read (`null` is a signed-out visitor). Slugs repeat across trees,
 * so a slug without `treeSlug` resolves in the primary skill tree only.
 */
export async function findNode(userId: string | null, ref: string, treeSlug?: string) {
  const tree = await readableTrees(userId);
  const byId = await prisma.skillNode.findFirst({
    where: { id: ref, ...ACTIVE, tree },
    select: { id: true, treeId: true },
  });
  if (byId) return byId;
  const inTree = await prisma.skillNode.findFirst({
    where: { slug: ref, ...ACTIVE, tree: { AND: [tree, { slug: treeSlug ?? PRIMARY_TREE_SLUG }] } },
    select: { id: true, treeId: true },
  });
  if (inTree || treeSlug) return inTree;
  // A slug the primary tree lacks still resolves when exactly one readable
  // skill tree has it, so /skills/<slug> works for every track's own slugs.
  const elsewhere = await prisma.skillNode.findMany({
    where: { slug: ref, ...ACTIVE, tree: { AND: [tree, { kind: 'SKILL' }] } },
    select: { id: true, treeId: true },
    take: 2,
  });
  return elsewhere.length === 1 ? elsewhere[0] : null;
}

/**
 * One node in full. Pass `null` for a signed-out visitor: the content is the
 * same, and the state is that of someone who has not started.
 */
export async function readNode(
  userId: string | null,
  ref: string,
  treeSlug?: string
): Promise<SkillNodeDetail> {
  const found = await findNode(userId, ref, treeSlug);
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
          where: PUBLISHED,
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          select: {
            id: true,
            key: true,
            title: true,
            type: true,
            origin: true,
            url: true,
            body: true,
            source: true,
            minutes: true,
            explainPrompt: true,
            modelAnswer: true,
            checkpoint: { select: { prompt: true, options: true } },
          },
        },
        courses: {
          orderBy: { sortOrder: 'asc' },
          select: { course: { select: { id: true, title: true, code: true } } },
        },
        dependents: { select: { skillId: true } },
      },
    }),
    standingsFor(prisma, userId, [found.treeId]),
    userId
      ? prisma.userContentProgress.findMany({
          where: { userId, content: { skillId: found.id } },
          select: { contentId: true },
        })
      : [],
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
      key: c.key ?? c.id,
      title: c.title,
      type: LESSON_TYPE[c.type],
      url: c.url,
      body: c.body,
      origin: c.origin,
      source: c.source,
      minutes: c.minutes,
      completed: completed.has(c.id),
      checkpoint: c.checkpoint,
      explainPrompt: c.modelAnswer ? c.explainPrompt : null,
    })),
    courses: node.courses.map((c) => c.course),
    prerequisites: refs(summary.prerequisiteIds),
    dependents: refs(node.dependents.map((d) => d.skillId)),
  };
}

/** The node, or a 404. */
async function requireNode(userId: string, ref: string, treeSlug?: string) {
  const found = await findNode(userId, ref, treeSlug);
  if (!found) throw notFound('Skill not found');
  return found;
}

/** A 409 while the node's prerequisites are still in the way. */
export async function assertUnlocked(
  tx: Prisma.TransactionClient,
  userId: string,
  node: { id: string; treeId: string }
): Promise<void> {
  const { byId } = await standingsFor(tx, userId, [node.treeId]);
  if (byId.get(node.id)?.state === 'locked') {
    throw conflict('Finish the skills this one depends on first.');
  }
}

/**
 * Record that the learner has begun a node. Repeating it changes nothing, and
 * a node that is already completed stays completed.
 */
async function markStarted(tx: Prisma.TransactionClient, userId: string, skillId: string) {
  const now = new Date();
  const where = { userId_skillId: { userId, skillId } };
  const existing = await tx.userSkillProgress.findUnique({
    where,
    select: { startedAt: true, completedAt: true },
  });

  if (!existing) {
    await tx.userSkillProgress.create({
      data: { userId, skillId, status: 'IN_PROGRESS', startedAt: now, lastPracticedAt: now },
    });
    return;
  }
  await tx.userSkillProgress.update({
    where,
    data: {
      lastPracticedAt: now,
      ...(existing.startedAt ? {} : { startedAt: now }),
      ...(existing.startedAt || existing.completedAt ? {} : { status: 'IN_PROGRESS' as const }),
    },
  });
}

export async function startNode(userId: string, ref: string, treeSlug?: string): Promise<string> {
  const node = await requireNode(userId, ref, treeSlug);
  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    await assertUnlocked(tx, userId, node);
    await markStarted(tx, userId, node.id);
  });
  return node.id;
}

/**
 * Tick or un-tick one lesson. The caller says which state it wants rather than
 * "toggle", so a repeated or retried request cannot pay twice.
 *
 * Ticking needs the node to be unlocked. Un-ticking never does: a lesson that
 * was paid for can always be handed back, even if the node has locked since.
 */
export async function setLesson(
  userId: string,
  ref: string,
  contentId: string,
  done: boolean,
  treeSlug?: string
): Promise<string> {
  const node = await requireNode(userId, ref, treeSlug);
  const lesson = await prisma.learningContent.findFirst({
    where: { id: contentId, skillId: node.id, ...PUBLISHED },
    select: { id: true },
  });
  if (!lesson) throw notFound('Lesson not found');

  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    await ensureProfile(tx, userId);
    const details = { skillId: node.id, contentId: lesson.id };

    if (done) {
      await assertUnlocked(tx, userId, node);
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

/** Slugs of every skill a signed-out visitor can open by slug alone, for the
 *  sitemap: the primary skill tree, the same rule as the public page. */
export async function listPublicSlugs(): Promise<{ slug: string; hasExercise: boolean }[]> {
  const nodes = await prisma.skillNode.findMany({
    where: { ...ACTIVE, tree: { ...PUBLIC_TREE, slug: PRIMARY_TREE_SLUG } },
    orderBy: { sortOrder: 'asc' },
    select: { slug: true, exercise: true },
    take: 2000,
  });
  return nodes.map((n) => ({ slug: n.slug, hasExercise: parseExercise(n.exercise) !== null }));
}
