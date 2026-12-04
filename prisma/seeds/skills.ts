import type { PrismaClient, ContentType, Difficulty, Prisma } from '@prisma/client';
import {
  branches,
  curriculum,
  type CurriculumSkill,
  type LessonKind,
} from './data/curriculum';
import { lessonExtras } from './data/lesson-extras';
import { log } from './context';
import { PRIMARY_TREE_SLUG } from '../../src/lib/skills/primary';

/**
 * The skill tree and the quest catalogue.
 *
 * The tree is the 25-node web development curriculum. It is the only skill
 * model: the map, the skill pages and the dashboard all read these rows.
 *
 * Fully idempotent, and safe on a database that still holds the earlier
 * 17-node tree. Those rows are renamed in place where a curriculum node covers
 * the same ground, so anything already pointing at them (assessments, results,
 * progress) keeps pointing at the right skill. The three with no counterpart
 * are retired, not deleted, because deleting a node cascades into results.
 */

export const TREE_SLUG = PRIMARY_TREE_SLUG;

/** Earlier slug -> the curriculum node that replaces it. */
export const LEGACY_RENAMES: Record<string, string> = {
  'web-fundamentals': 'web-platform',
  html: 'html-css-essentials',
  css: 'modern-css',
  javascript: 'js-modern',
  git: 'git-github-flow',
  tailwind: 'tailwind-shadcn',
  react: 'react-19',
  'react-hooks': 'react-patterns',
  'state-mgmt': 'data-fetching',
  nextjs: 'nextjs-app-router',
  databases: 'databases-postgres',
  fullstack: 'capstone-saas',
};

/** Earlier nodes the curriculum folds into a neighbour. */
export const LEGACY_RETIRED = ['responsive', 'dom', 'async-js'];

/** Catalog courses that teach a node, by course code. */
const NODE_COURSES: Record<string, string[]> = {
  'react-19': ['FSO-CORE'],
  testing: ['FSO-CORE'],
  typescript: ['FSO-EXT'],
};

export const DIFFICULTY: Record<CurriculumSkill['difficulty'], Difficulty> = {
  beginner: 'BEGINNER',
  intermediate: 'INTERMEDIATE',
  advanced: 'ADVANCED',
};

export const CONTENT_TYPE: Record<LessonKind, ContentType> = {
  read: 'ARTICLE',
  watch: 'VIDEO',
  doc: 'RESOURCE',
  note: 'NOTE',
};

/** 15 XP for each estimated hour, rounded to the nearest ten. */
export function xpForHours(hours: number): number {
  return Math.max(10, Math.round((hours * 15) / 10) * 10);
}

export function branchSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, ' ')
    .trim()
    .replace(/[^a-z0-9]+/g, '-');
}

async function upsertLesson(
  prisma: PrismaClient,
  skillId: string,
  key: string,
  data: Omit<Prisma.LearningContentUncheckedCreateInput, 'skillId' | 'key'>
): Promise<void> {
  await prisma.learningContent.upsert({
    where: { skillId_key: { skillId, key } },
    update: data,
    create: { ...data, key, skillId },
  });
}

export async function seedSkills(prisma: PrismaClient): Promise<void> {
  const tree = await prisma.skillTree.upsert({
    where: { slug: TREE_SLUG },
    update: {},
    create: {
      slug: TREE_SLUG,
      name: 'Web Development',
      description:
        'From how the web works to a shipped product. The complete path to becoming a web developer.',
      category: 'Web Development',
      sortOrder: 0,
    },
  });

  const branchIds: Record<string, string> = {};
  for (const b of branches) {
    const slug = branchSlug(b.name);
    const fields = { name: b.name, description: b.description, sortOrder: b.order };
    const branch = await prisma.skillBranch.upsert({
      where: { treeId_slug: { treeId: tree.id, slug } },
      update: fields,
      create: { ...fields, slug, treeId: tree.id },
      select: { id: true },
    });
    branchIds[b.name] = branch.id;
  }

  // Rename before upserting, so the upsert below finds the existing row
  // instead of creating a second node beside it.
  const existing = await prisma.skillNode.findMany({
    where: { treeId: tree.id },
    select: { slug: true },
  });
  const present = new Set(existing.map((n) => n.slug));
  for (const [from, to] of Object.entries(LEGACY_RENAMES)) {
    if (!present.has(from) || present.has(to)) continue;
    await prisma.skillNode.update({
      where: { treeId_slug: { treeId: tree.id, slug: from } },
      data: { slug: to },
    });
  }

  const nodeIds: Record<string, string> = {};
  let lessonCount = 0;
  for (const [i, skill] of curriculum.entries()) {
    const fields = {
      name: skill.name,
      description: skill.description,
      whyNow: skill.whyNow,
      estimatedHours: skill.estimatedHours,
      difficulty: DIFFICULTY[skill.difficulty],
      topics: skill.topics,
      xp: xpForHours(skill.estimatedHours),
      exercise: skill.exercise as unknown as Prisma.InputJsonValue,
      branchId: branchIds[skill.branch],
      sortOrder: i,
      retiredAt: null,
    };
    const node = await prisma.skillNode.upsert({
      where: { treeId_slug: { treeId: tree.id, slug: skill.slug } },
      update: fields,
      create: { ...fields, slug: skill.slug, treeId: tree.id },
      select: { id: true },
    });
    nodeIds[skill.slug] = node.id;

    for (const [order, lesson] of skill.lessons.entries()) {
      const content = {
        title: lesson.title,
        type: CONTENT_TYPE[lesson.kind],
        url: lesson.url ?? null,
        body: lesson.body ?? null,
        origin: lesson.kind === 'note' && lesson.body ? ('NORTH' as const) : ('CURATED' as const),
        source: lesson.source ?? null,
        minutes: lesson.estimatedMinutes,
        sortOrder: order,
      };
      await prisma.learningContent.upsert({
        where: { skillId_key: { skillId: node.id, key: lesson.id } },
        update: content,
        create: { ...content, key: lesson.id, skillId: node.id },
      });
      lessonCount += 1;
    }
  }

  // Authored extras follow the curriculum lessons: note first, then the video.
  // Checkpoints are only created where none exists, so admin edits survive and
  // no stored answer points at a rewritten question.
  let extraCount = 0;
  let checkpointCount = 0;
  for (const [slug, extra] of Object.entries(lessonExtras)) {
    const skillId = nodeIds[slug];
    if (!skillId) throw new Error(`lesson-extras: unknown skill "${slug}"`);
    const base = curriculum.find((s) => s.slug === slug)?.lessons.length ?? 0;
    const { note, explain } = extra;
    await upsertLesson(prisma, skillId, note.key, {
      title: note.title,
      type: 'NOTE',
      body: note.body,
      origin: 'NORTH',
      source: 'North',
      minutes: note.minutes,
      sortOrder: base,
      explainPrompt: explain.prompt,
      modelAnswer: explain.modelAnswer,
      explainRubric: explain.rubric,
    });
    extraCount += 1;
    for (const [i, v] of extra.videos.entries()) {
      await upsertLesson(prisma, skillId, v.key, {
        title: v.title,
        type: 'VIDEO',
        url: v.url,
        origin: 'CURATED',
        source: v.source,
        minutes: v.minutes,
        sortOrder: base + 1 + i,
      });
      extraCount += 1;
    }
    for (const [key, cp] of Object.entries(extra.checkpoints)) {
      const lesson = await prisma.learningContent.findUnique({
        where: { skillId_key: { skillId, key } },
        select: { id: true },
      });
      if (!lesson) throw new Error(`lesson-extras: "${slug}" has a checkpoint for unknown lesson "${key}"`);
      const made = await prisma.lessonCheckpoint.createMany({
        data: [{ contentId: lesson.id, ...cp, options: [...cp.options] }],
        skipDuplicates: true,
      });
      checkpointCount += made.count;
    }
  }

  const retired = await prisma.skillNode.updateMany({
    where: { treeId: tree.id, slug: { in: LEGACY_RETIRED }, retiredAt: null },
    data: { retiredAt: new Date() },
  });

  // The curriculum owns the edges of its own nodes. Edges left over from the
  // earlier tree, and any that touch a retired node, are removed.
  const wanted = new Set<string>();
  for (const skill of curriculum) {
    for (const p of skill.prerequisites) {
      if (!nodeIds[p]) throw new Error(`Skill "${skill.slug}" lists unknown prerequisite "${p}"`);
      wanted.add(`${nodeIds[skill.slug]}:${nodeIds[p]}`);
    }
  }
  const edges = await prisma.skillPrerequisite.findMany({
    where: { skill: { treeId: tree.id } },
    select: { skillId: true, prerequisiteId: true },
  });
  for (const edge of edges) {
    if (wanted.has(`${edge.skillId}:${edge.prerequisiteId}`)) continue;
    await prisma.skillPrerequisite.delete({ where: { skillId_prerequisiteId: edge } });
  }
  for (const key of wanted) {
    const [skillId, prerequisiteId] = key.split(':');
    await prisma.skillPrerequisite.upsert({
      where: { skillId_prerequisiteId: { skillId, prerequisiteId } },
      update: {},
      create: { skillId, prerequisiteId },
    });
  }

  let linkCount = 0;
  for (const [slug, codes] of Object.entries(NODE_COURSES)) {
    for (const [order, code] of codes.entries()) {
      const course = await prisma.course.findUnique({ where: { code }, select: { id: true } });
      if (!course || !nodeIds[slug]) continue;
      await prisma.skillNodeCourse.upsert({
        where: { nodeId_courseId: { nodeId: nodeIds[slug], courseId: course.id } },
        update: { sortOrder: order },
        create: { nodeId: nodeIds[slug], courseId: course.id, sortOrder: order },
      });
      linkCount += 1;
    }
  }

  log(
    `✓ skills: 1 tree, ${branches.length} branches, ${curriculum.length} nodes (${retired.count} retired), ${lessonCount} lessons, ${extraCount} authored lessons, ${checkpointCount} new checkpoints, ${wanted.size} prerequisites, ${linkCount} course links`
  );
}
