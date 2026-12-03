import type { ContentType, Difficulty, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict, notFound } from '@/lib/api/errors';
import { wouldCreateCycle } from '@/lib/skills/state';
import type { AdminSkillMutation } from '@/lib/skills/admin-schemas';
import type { LessonOrigin, LessonType, SkillDifficulty, TreeKindName } from '@/lib/skills/types';

/**
 * The skill tree as an admin edits it: every tree, published or not, and
 * every node, retired or not. No learner state, because none applies.
 *
 * Nodes are retired, never deleted. Deleting one would cascade into the
 * assessments, results and progress that point at it.
 */

/**
 * Set, replace or (with null) remove a lesson's checkpoint. Changing the
 * question, options or right answer, or removing it, deletes the learners'
 * stored answers so none shows a stale "correct". XP already paid stays.
 */
async function setCheckpoint(contentId: string, checkpoint: AdminCheckpoint | null) {
  await prisma.$transaction(async (tx) => {
    const old = await tx.lessonCheckpoint.findUnique({ where: { contentId } });
    const changed =
      old &&
      (!checkpoint ||
        old.prompt !== checkpoint.prompt ||
        old.answerIndex !== checkpoint.answerIndex ||
        JSON.stringify(old.options) !== JSON.stringify(checkpoint.options));
    if (old && changed) await tx.checkpointAnswer.deleteMany({ where: { checkpointId: old.id } });
    if (!checkpoint) {
      await tx.lessonCheckpoint.deleteMany({ where: { contentId } });
      return;
    }
    await tx.lessonCheckpoint.upsert({
      where: { contentId },
      create: { contentId, ...checkpoint },
      update: checkpoint,
    });
  });
}

export interface AdminCheckpoint {
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string | null;
}

export interface AdminLesson {
  id: string;
  title: string;
  type: LessonType;
  url: string | null;
  body: string | null;
  source: string | null;
  minutes: number;
  origin: LessonOrigin;
  status: 'DRAFT' | 'PUBLISHED';
  explainPrompt: string | null;
  modelAnswer: string | null;
  checkpoint: AdminCheckpoint | null;
}

export interface AdminNode {
  id: string;
  slug: string;
  name: string;
  description: string;
  whyNow: string | null;
  branchId: string | null;
  difficulty: SkillDifficulty;
  estimatedHours: number;
  xp: number;
  passPercent: number;
  topics: string[];
  retired: boolean;
  prerequisiteIds: string[];
  lessons: AdminLesson[];
  /** Learners with any progress recorded on this node. */
  learners: number;
}

export interface AdminTree {
  id: string;
  slug: string;
  name: string;
  description: string;
  kind: TreeKindName;
  published: boolean;
  branches: { id: string; slug: string; name: string; description: string }[];
  nodes: AdminNode[];
}

const TO_DIFFICULTY = {
  beginner: 'BEGINNER',
  intermediate: 'INTERMEDIATE',
  advanced: 'ADVANCED',
} as const satisfies Record<SkillDifficulty, Difficulty>;

const TO_CONTENT = {
  article: 'ARTICLE',
  video: 'VIDEO',
  resource: 'RESOURCE',
  note: 'NOTE',
} as const satisfies Record<LessonType, ContentType>;

const lower = <T extends string>(value: T) => value.toLowerCase() as Lowercase<T>;

export async function readAdminTrees(): Promise<AdminTree[]> {
  const trees = await prisma.skillTree.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    take: 200,
    include: {
      branches: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
      nodes: {
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        include: {
          prerequisites: { select: { prerequisiteId: true } },
          content: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], include: { checkpoint: true } },
          _count: { select: { progress: true } },
        },
      },
    },
  });

  return trees.map((tree) => ({
    id: tree.id,
    slug: tree.slug,
    name: tree.name,
    description: tree.description,
    kind: lower(tree.kind),
    published: tree.published,
    branches: tree.branches.map(({ id, slug, name, description }) => ({
      id,
      slug,
      name,
      description,
    })),
    nodes: tree.nodes.map((node) => ({
      id: node.id,
      slug: node.slug,
      name: node.name,
      description: node.description,
      whyNow: node.whyNow,
      branchId: node.branchId,
      difficulty: lower(node.difficulty),
      estimatedHours: node.estimatedHours,
      xp: node.xp,
      passPercent: node.passPercent,
      topics: node.topics,
      retired: node.retiredAt !== null,
      prerequisiteIds: node.prerequisites.map((p) => p.prerequisiteId),
      lessons: node.content.map((c) => ({
        id: c.id,
        title: c.title,
        type: lower(c.type),
        url: c.url,
        body: c.body,
        source: c.source,
        minutes: c.minutes,
        origin: c.origin,
        status: c.status,
        explainPrompt: c.explainPrompt,
        modelAnswer: c.modelAnswer,
        checkpoint: c.checkpoint && {
          prompt: c.checkpoint.prompt,
          options: c.checkpoint.options,
          answerIndex: c.checkpoint.answerIndex,
          explanation: c.checkpoint.explanation,
        },
      })),
      learners: node._count.progress,
    })),
  }));
}

/** A branch may only hold nodes of its own tree. */
async function assertBranchInTree(branchId: string | null | undefined, treeId: string) {
  if (!branchId) return;
  const branch = await prisma.skillBranch.findUnique({
    where: { id: branchId },
    select: { treeId: true },
  });
  if (!branch || branch.treeId !== treeId)
    throw badRequest('That branch is not part of this tree.');
}

/**
 * One structural edit at a time per tree. Setting prerequisites and retiring
 * both take this, so neither can act on a tree the other is half way through
 * changing: two admins cannot each add half of a loop, or link to a skill in
 * the moment it is retired.
 */
async function lockTree(tx: Prisma.TransactionClient, treeId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`skill-tree:${treeId}`}))`;
}

/**
 * Replace a node's prerequisites. Every prerequisite must be a live node of
 * the same tree, and the result must still be a tree: no node may end up
 * depending on itself, however long the chain.
 */
async function setPrerequisites(nodeId: string, prerequisiteIds: string[]): Promise<void> {
  const wanted = [...new Set(prerequisiteIds)];

  await prisma.$transaction(async (tx) => {
    const node = await tx.skillNode.findUnique({ where: { id: nodeId }, select: { treeId: true } });
    if (!node) throw notFound('Skill not found');
    await lockTree(tx, node.treeId);

    const siblings = await tx.skillNode.findMany({
      where: { treeId: node.treeId },
      select: { id: true, retiredAt: true, prerequisites: { select: { prerequisiteId: true } } },
    });
    const byId = new Map(siblings.map((s) => [s.id, s]));
    if (byId.get(nodeId)?.retiredAt) {
      throw badRequest('Restore this skill before giving it prerequisites.');
    }
    for (const id of wanted) {
      const other = byId.get(id);
      if (!other) throw badRequest('A prerequisite must be a skill in the same tree.');
      if (other.retiredAt) throw badRequest('A retired skill cannot be a prerequisite.');
    }

    // Check against the graph as it would be: this node's old edges are gone.
    const graph = siblings.map((s) => ({
      id: s.id,
      prerequisiteIds: s.id === nodeId ? [] : s.prerequisites.map((p) => p.prerequisiteId),
    }));
    for (const id of wanted) {
      if (wouldCreateCycle(graph, nodeId, id)) {
        throw badRequest('That would make a skill depend on itself.');
      }
    }

    await tx.skillPrerequisite.deleteMany({ where: { skillId: nodeId } });
    if (wanted.length > 0) {
      await tx.skillPrerequisite.createMany({
        data: wanted.map((prerequisiteId) => ({ skillId: nodeId, prerequisiteId })),
      });
    }
  });
}

/** Apply one admin change. Returns the id of the row it touched. */
export async function mutateSkills(m: AdminSkillMutation): Promise<string> {
  switch (m.op) {
    case 'tree.update':
      return (await prisma.skillTree.update({ where: { id: m.id }, data: m.data })).id;

    case 'branch.create': {
      const last = await prisma.skillBranch.aggregate({
        where: { treeId: m.data.treeId },
        _max: { sortOrder: true },
      });
      const sortOrder = (last._max.sortOrder ?? -1) + 1;
      return (await prisma.skillBranch.create({ data: { ...m.data, sortOrder } })).id;
    }
    case 'branch.update':
      return (await prisma.skillBranch.update({ where: { id: m.id }, data: m.data })).id;

    case 'node.create': {
      const { difficulty, ...rest } = m.data;
      await assertBranchInTree(rest.branchId, rest.treeId);
      const last = await prisma.skillNode.aggregate({
        where: { treeId: rest.treeId },
        _max: { sortOrder: true },
      });
      const node = await prisma.skillNode.create({
        data: {
          ...rest,
          difficulty: TO_DIFFICULTY[difficulty],
          sortOrder: (last._max.sortOrder ?? -1) + 1,
        },
      });
      return node.id;
    }
    case 'node.update': {
      const { difficulty, ...rest } = m.data;
      const node = await prisma.skillNode.findUnique({
        where: { id: m.id },
        select: { treeId: true },
      });
      if (!node) throw notFound('Skill not found');
      await assertBranchInTree(rest.branchId, node.treeId);
      await prisma.skillNode.update({
        where: { id: m.id },
        data: { ...rest, ...(difficulty ? { difficulty: TO_DIFFICULTY[difficulty] } : {}) },
      });
      return m.id;
    }
    case 'node.retire': {
      await prisma.$transaction(async (tx) => {
        const node = await tx.skillNode.findUnique({
          where: { id: m.id },
          select: { treeId: true },
        });
        if (!node) throw notFound('Skill not found');
        await lockTree(tx, node.treeId);
        await tx.skillNode.update({
          where: { id: m.id },
          data: { retiredAt: m.retired ? new Date() : null },
        });
        // A retired node gates nothing, so its edges go with it. Bringing it
        // back does not restore them: an admin sets them again on purpose.
        if (m.retired) {
          await tx.skillPrerequisite.deleteMany({
            where: { OR: [{ skillId: m.id }, { prerequisiteId: m.id }] },
          });
        }
      });
      return m.id;
    }
    case 'node.setPrerequisites':
      await setPrerequisites(m.id, m.prerequisiteIds);
      return m.id;

    case 'lesson.create': {
      const { nodeId, type, checkpoint, ...rest } = m.data;
      const last = await prisma.learningContent.aggregate({
        where: { skillId: nodeId },
        _max: { sortOrder: true },
      });
      const lesson = await prisma.learningContent.create({
        data: {
          ...rest,
          type: TO_CONTENT[type],
          skillId: nodeId,
          sortOrder: (last._max.sortOrder ?? -1) + 1,
        },
      });
      if (checkpoint) await setCheckpoint(lesson.id, checkpoint);
      return lesson.id;
    }
    case 'lesson.update': {
      const { type, checkpoint, ...rest } = m.data;
      // Drafting a finished lesson would re-lock nodes learners already cleared.
      if (rest.status === 'DRAFT' && (await prisma.userContentProgress.count({ where: { contentId: m.id } })) > 0) {
        throw conflict('Learners have finished this lesson, so it stays published.');
      }
      await prisma.learningContent.update({
        where: { id: m.id },
        data: { ...rest, ...(type ? { type: TO_CONTENT[type] } : {}) },
      });
      if (checkpoint !== undefined) await setCheckpoint(m.id, checkpoint);
      return m.id;
    }
    case 'lesson.delete':
      await prisma.learningContent.delete({ where: { id: m.id } });
      return m.id;
  }
}
