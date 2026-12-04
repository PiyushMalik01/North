import type { Difficulty, PrismaClient } from '@prisma/client';
import { DEFAULT_SECTIONS } from '../../src/lib/assessments/defaults';
import {
  practiceBank,
  questionBank,
  type SeedChoiceQuestion,
  type SeedReasoningQuestion,
} from './data/questions';
import { TREE_SLUG } from './skills';
import { log } from './context';

export type PoolSet = {
  choice: SeedChoiceQuestion[];
  reasoning?: SeedReasoningQuestion[];
};

/** Upsert one skill's questions by key. Returns how many were written. */
export async function upsertQuestionSet(
  prisma: PrismaClient,
  skillId: string,
  set: PoolSet,
  practice: boolean
): Promise<number> {
  const reasoning = set.reasoning ?? [];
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
    ...reasoning.map((q) => ({
      key: q.key,
      kind: 'REASONING' as const,
      prompt: q.prompt,
      options: [],
      answerIndex: null,
      explanation: null,
      rubric: q.rubric,
    })),
  ];
  for (const base of items) {
    const item = { ...base, practice };
    await prisma.question.upsert({
      where: { key: item.key },
      update: item,
      create: { ...item, skillId },
    });
  }
  return items.length;
}

/** The default skill test and its sections, created once so an admin's edits survive a re-seed. */
export async function ensureSkillTests(
  prisma: PrismaClient,
  nodes: { id: string; name: string; difficulty: Difficulty }[]
): Promise<void> {
  for (const node of nodes) {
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
}

/**
 * The question bank, and a test for every skill node.
 *
 * Questions upsert by `key`, so a re-run updates their content and never
 * duplicates. Bank keys are owned by this seed: an admin's edit to one is
 * overwritten on the next run. The practice pool shares the loop with `practice: true`, and the
 * bank writes `practice: false`, so a key that moves between the two is corrected. Questions added under other keys are left alone. Tests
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
  const sets: { set: PoolSet & { skill: string }; practice: boolean }[] = [
    ...questionBank.map((set) => ({ set, practice: false })),
    ...practiceBank.map((set) => ({ set, practice: true })),
  ];
  for (const { set, practice } of sets) {
    const skillId = skillIds.get(set.skill);
    if (!skillId) throw new Error(`Question skill "${set.skill}" is not in the ${TREE_SLUG} tree`);
    questionCount += await upsertQuestionSet(prisma, skillId, set, practice);
  }

  const live = await prisma.skillNode.findMany({
    // Only this tree has a bank. Other trees get a test when a learner first starts one.
    where: { retiredAt: null, tree: { slug: TREE_SLUG } },
    select: { id: true, name: true, difficulty: true },
  });
  await ensureSkillTests(prisma, live);

  log(`✓ questions: ${questionCount} questions, ${live.length} skill tests`);
}
