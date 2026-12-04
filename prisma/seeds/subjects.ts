import type { Difficulty, PrismaClient } from '@prisma/client';
import { subjects } from './data/subjects';
import type { SubjectData } from './data/subjects/types';
import { ensureSkillTests, upsertQuestionSet } from './questions';
import { branchSlug, xpForHours } from './skills';
import { log } from './context';

/**
 * The platform subject trees (kind SUBJECT), written from
 * `prisma/seeds/data/subjects/<tree-slug>/`.
 *
 * Idempotent, and it never touches another tree. Question keys carry the tree
 * slug, so node slugs may repeat across trees. Like the web tree, the bank is
 * owned by the seed (re-seeding overwrites an edit), while tests and their
 * sections are created once. A new tree is created unpublished and published once
 * its subject is fully seeded; an existing tree keeps its `published` flag (admins own it).
 * shortcut: a topic dropped from the data is not retired here; do that by hand.
 */
const DIFFICULTY: Record<'beginner' | 'intermediate' | 'advanced', Difficulty> = {
  beginner: 'BEGINNER',
  intermediate: 'INTERMEDIATE',
  advanced: 'ADVANCED',
};

async function seedSubject(prisma: PrismaClient, subject: SubjectData, order: number): Promise<number> {
  const treeFields = {
    name: subject.name,
    description: subject.description,
    category: subject.category,
    sortOrder: order,
    kind: 'SUBJECT' as const,
    ownerType: 'PLATFORM' as const,
  };
  const existing = await prisma.skillTree.findUnique({ where: { slug: subject.slug }, select: { id: true } });
  const tree = await prisma.skillTree.upsert({
    where: { slug: subject.slug },
    update: treeFields,
    create: { ...treeFields, slug: subject.slug, published: false },
  });

  const nodeIds = new Map<string, string>();
  const nodes: { id: string; name: string; difficulty: Difficulty }[] = [];
  let sortOrder = 0;
  let questions = 0;
  for (const [unitIndex, unit] of subject.units.entries()) {
    const slug = branchSlug(unit.name);
    const branchFields = { name: unit.name, description: unit.description, sortOrder: unitIndex };
    const branch = await prisma.skillBranch.upsert({
      where: { treeId_slug: { treeId: tree.id, slug } },
      update: branchFields,
      create: { ...branchFields, slug, treeId: tree.id },
      select: { id: true },
    });
    for (const topic of unit.topics) {
      const difficulty = DIFFICULTY[topic.difficulty];
      const fields = {
        name: topic.name,
        description: topic.description,
        whyNow: topic.whyNow,
        estimatedHours: topic.estimatedHours,
        difficulty,
        topics: topic.syllabus,
        xp: xpForHours(topic.estimatedHours),
        branchId: branch.id,
        sortOrder: sortOrder++,
        retiredAt: null,
      };
      const node = await prisma.skillNode.upsert({
        where: { treeId_slug: { treeId: tree.id, slug: topic.slug } },
        update: fields,
        create: { ...fields, slug: topic.slug, treeId: tree.id },
        select: { id: true },
      });
      nodeIds.set(topic.slug, node.id);
      nodes.push({ id: node.id, name: topic.name, difficulty });
      questions += await upsertQuestionSet(prisma, node.id, topic, false);
      questions += await upsertQuestionSet(prisma, node.id, { choice: topic.practice }, true);
    }
  }

  const wanted = new Set<string>();
  for (const topic of subject.units.flatMap((u) => u.topics)) {
    for (const p of topic.prerequisites) {
      const prerequisiteId = nodeIds.get(p);
      if (!prerequisiteId) throw new Error(`${subject.slug}:${topic.slug} lists unknown prerequisite "${p}"`);
      wanted.add(`${nodeIds.get(topic.slug)}:${prerequisiteId}`);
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

  await ensureSkillTests(prisma, nodes);
  if (!existing) await prisma.skillTree.update({ where: { id: tree.id }, data: { published: true } });
  return questions;
}

export async function seedSubjects(prisma: PrismaClient): Promise<void> {
  let questions = 0;
  for (const [i, subject] of subjects.entries()) {
    questions += await seedSubject(prisma, subject, 10 + i);
  }
  log(`✓ subjects: ${subjects.length} trees, ${questions} questions`);
}
