import { prisma } from '@/lib/prisma';
import { readableTrees, readableTreesOf } from '@/lib/skills/access';
import { auraOf, titlesOf } from '@/lib/play/rules';
import type { DimNode, Title } from '@/lib/play/types';

/**
 * The learner's dim nodes, Aura and titles: four queries however many nodes.
 * Aura counts passed nodes only (`UserSkillProgress.completedAt`), so a node that
 * was only placed adds nothing. The best score is `AssessmentResult.score`, which
 * grading keeps at the highest percent; a passed node with none counts 0.
 */
export async function readDimAndAura(
  userId: string
): Promise<{ dim: DimNode[]; aura: number; titles: Title[] }> {
  // Branches of the skill map only: never a subject tree or a tree the learner may not read.
  const tree = await readableTreesOf(userId, 'SKILL');
  // Passed, best score and memory feed echoes, dim and Aura, which span every readable tree of any kind.
  const readable = await readableTrees(userId);
  const [progress, results, memories, branches] = await Promise.all([
    prisma.userSkillProgress.findMany({
      where: { userId, completedAt: { not: null }, skill: { retiredAt: null, tree: readable } },
      select: { skillId: true },
    }),
    prisma.assessmentResult.findMany({
      where: { userId, passed: true, assessment: { skill: { tree: readable } } },
      select: { score: true, assessment: { select: { skillId: true } } },
    }),
    prisma.nodeMemory.findMany({
      where: { userId, skill: { tree: readable } },
      select: {
        skillId: true,
        box: true,
        dimmedAt: true,
        rightInARow: true,
        skill: { select: { slug: true, name: true } },
      },
    }),
    prisma.skillBranch.findMany({
      where: { tree },
      select: { id: true, name: true, nodes: { where: { retiredAt: null }, select: { id: true } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
  ]);
  const passed = new Set(progress.map((p) => p.skillId));
  const best = new Map<string, number>();
  for (const r of results) {
    const id = r.assessment.skillId;
    if (!id) continue;
    best.set(id, Math.max(best.get(id) ?? 0, r.score));
  }
  const memory = new Map(memories.map((m) => [m.skillId, { box: m.box, dim: m.dimmedAt !== null }]));
  const aura = auraOf(
    [...passed].map((id) => ({
      score: best.get(id) ?? 0,
      box: memory.get(id)?.box ?? 0,
      dim: memory.get(id)?.dim ?? false,
    }))
  );
  return {
    dim: memories.flatMap((m) =>
      m.dimmedAt && passed.has(m.skillId)
        ? [
            {
              skillId: m.skillId,
              slug: m.skill.slug,
              name: m.skill.name,
              dimmedAt: m.dimmedAt.toISOString(),
              rightInARow: m.rightInARow,
            },
          ]
        : []
    ),
    aura,
    titles: titlesOf(
      passed,
      branches.map((b) => ({ id: b.id, name: b.name, nodeIds: b.nodes.map((n) => n.id) })),
      memory
    ),
  };
}
