import type { PrismaClient } from '@prisma/client';
import { DEFAULT_SECTIONS } from '../../src/lib/assessments/defaults';
import { questionBank } from './data/questions';
import { TREE_SLUG } from './skills';
import { log } from './context';

/**
 * The question bank, and a test for every skill node.
 *
 * Questions upsert by `key`, so a re-run updates their content and never
 * duplicates. Bank keys are owned by this seed: an admin's edit to one is
 * overwritten on the next run. Questions added under other keys are left alone. Tests
 * and their sections are created once with an empty `update`, so an admin's
 * edits survive a re-seed.
 */
export async function seedQuestions(prisma: PrismaClient): Promise<void> {
  const nodes = await prisma.skillNode.findMany({
    where: { tree: { slug: TREE_SLUG } },
    select: { id: true, slug: true },
  });
  const skillIds = new Map(nodes.map((n) => [n.slug, n.id]));

  let questionCount = 0;
  for (const set of questionBank) {
    const skillId = skillIds.get(set.skill);
    if (!skillId) throw new Error(`Question bank skill "${set.skill}" is not in the ${TREE_SLUG} tree`);

    const items = [
      ...set.choice.map((q) => ({
        key: q.key,
        kind: q.kind,
        prompt: q.prompt,
        options: q.options,
        answerIndex: q.answer,
        explanation: q.explanation,
        rubric: [],
      })),
      ...set.reasoning.map((q) => ({
        key: q.key,
        kind: 'REASONING' as const,
        prompt: q.prompt,
        options: [],
        answerIndex: null,
        explanation: null,
        rubric: q.rubric,
      })),
    ];
    for (const item of items) {
      await prisma.question.upsert({
        where: { key: item.key },
        update: item,
        create: { ...item, skillId },
      });
      questionCount += 1;
    }
  }

  const live = await prisma.skillNode.findMany({
    // Only this tree has a bank. Other trees get a test when a learner first starts one.
    where: { retiredAt: null, tree: { slug: TREE_SLUG } },
    select: { id: true, name: true, difficulty: true },
  });
  for (const node of live) {
    const assessment = await prisma.assessment.upsert({
      where: { id: `skill:${node.id}` },
      update: {},
      create: {
        id: `skill:${node.id}`,
        type: 'SKILL',
        title: node.name,
        description: `Prove ${node.name}: a quiz, rapid fire and a written reasoning task.`,
        skillId: node.id,
        difficulty: node.difficulty,
        points: 100,
      },
      select: { id: true },
    });
    for (const section of DEFAULT_SECTIONS) {
      await prisma.assessmentSection.upsert({
        where: { assessmentId_kind: { assessmentId: assessment.id, kind: section.kind } },
        update: {},
        create: { ...section, assessmentId: assessment.id },
      });
    }
  }

  log(`✓ questions: ${questionCount} in the bank, ${live.length} skill tests`);
}
