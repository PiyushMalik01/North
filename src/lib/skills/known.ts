import type { Difficulty } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict, notFound } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { lockUser } from '@/lib/progress/service';
import { shuffle } from '@/lib/assessments/scoring';
import { findNode } from '@/lib/skills/service';
import { readableTreesOf } from '@/lib/skills/access';
import { TOKEN_TTL_MS, signPlacement, verifyPlacement } from '@/lib/skills/placementToken';
import type {
  KnownClaim,
  PlacementResult,
  PlacementStart,
  SkillDifficulty,
} from '@/lib/skills/types';

/** Questions in one placement check. */
export const PLACEMENT_QUESTIONS = 5;

const TO_DB: Record<SkillDifficulty, Difficulty> = {
  beginner: 'BEGINNER',
  intermediate: 'INTERMEDIATE',
  advanced: 'ADVANCED',
};
const FROM_DB: Record<Difficulty, SkillDifficulty> = {
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
};

export async function readClaims(userId: string): Promise<KnownClaim[]> {
  const rows = await prisma.userSkillProgress.findMany({
    where: { userId, claimedLevel: { not: null } },
    orderBy: { skillId: 'asc' },
    select: { skillId: true, claimedLevel: true, placementScore: true, placedAt: true },
  });
  return rows.map((r) => ({
    nodeId: r.skillId,
    level: FROM_DB[r.claimedLevel!],
    placementScore: r.placedAt ? r.placementScore : null,
    placed: r.placedAt !== null,
  }));
}

/**
 * Replace the learner's whole set of claims. A claim is only a statement: it
 * never touches status, completion, placement or XP.
 */
export async function replaceClaims(
  userId: string,
  skills: { nodeId: string; level: SkillDifficulty }[]
): Promise<KnownClaim[]> {
  const ids = skills.map((s) => s.nodeId);
  if (new Set(ids).size !== ids.length) throw badRequest('Each skill can be listed once.');

  // Known skills are claims on the skill map: nodes of skill trees the learner may read.
  const tree = await readableTreesOf(userId, 'SKILL');
  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const live = await tx.skillNode.count({
      where: { id: { in: ids }, retiredAt: null, tree },
    });
    if (live !== ids.length) throw badRequest('One of those skills does not exist.');

    await tx.userSkillProgress.updateMany({
      // A placed skill stays claimed: the pass was earned on that claim.
      where: { userId, claimedLevel: { not: null }, placedAt: null, skillId: { notIn: ids } },
      data: { claimedLevel: null },
    });
    for (const s of skills) {
      const claimedLevel = TO_DB[s.level];
      await tx.userSkillProgress.upsert({
        where: { userId_skillId: { userId, skillId: s.nodeId } },
        create: { userId, skillId: s.nodeId, claimedLevel },
        update: { claimedLevel },
      });
    }
  });
  return readClaims(userId);
}

/** The node, if the learner may sit its placement check; otherwise a 404 or 409. */
async function requireEligible(userId: string, ref: string, treeSlug?: string) {
  const found = await findNode(userId, ref, treeSlug);
  if (!found) throw notFound('Skill not found');
  const row = await prisma.userSkillProgress.findUnique({
    where: { userId_skillId: { userId, skillId: found.id } },
    select: { claimedLevel: true, completedAt: true, placedAt: true },
  });
  if (!row?.claimedLevel) throw conflict('Say you know this skill first.');
  if (row.completedAt) throw conflict('You have already completed this skill.');
  if (row.placedAt) throw conflict('You have already placed out of this skill.');
  return found;
}

export async function startPlacement(
  userId: string,
  ref: string,
  treeSlug?: string
): Promise<PlacementStart> {
  const node = await requireEligible(userId, ref, treeSlug);
  const pool = await prisma.question.findMany({
    // Practice questions can be seen in play first, so placement never draws them.
    where: { skillId: node.id, kind: 'QUIZ', retiredAt: null, practice: false },
    select: { id: true, prompt: true, options: true },
  });
  if (pool.length < PLACEMENT_QUESTIONS) {
    throw conflict('This skill has no placement check yet.');
  }
  await enforce(`placement:${userId}:${node.id}`, 3, 24 * 60 * 60_000);

  const questions = shuffle(pool).slice(0, PLACEMENT_QUESTIONS);
  return {
    token: signPlacement(
      userId,
      node.id,
      questions.map((q) => q.id)
    ),
    questions: questions.map((q) => ({ id: q.id, prompt: q.prompt, options: q.options })),
  };
}

export async function submitPlacement(
  userId: string,
  ref: string,
  token: string,
  answers: (number | null)[],
  treeSlug?: string
): Promise<PlacementResult> {
  const node = await requireEligible(userId, ref, treeSlug);
  const ids = verifyPlacement(token, userId, node.id);
  if (!ids || ids.length !== answers.length) throw badRequest('This check has expired. Start again.');
  // Three hand-ins a day per skill, the same as starts.
  await enforce(`placement-submit:${userId}:${node.id}`, 3, 24 * 60 * 60_000);
  // And one hand-in per token, so a second one cannot probe other answers.
  await enforce(`placement-token:${token.split('.')[1]}`, 1, TOKEN_TTL_MS);

  const [questions, skill] = await Promise.all([
    prisma.question.findMany({
      where: { id: { in: ids }, skillId: node.id, kind: 'QUIZ' },
      select: { id: true, answerIndex: true },
    }),
    prisma.skillNode.findUniqueOrThrow({ where: { id: node.id }, select: { passPercent: true } }),
  ]);
  const right = new Map(questions.map((q) => [q.id, q.answerIndex]));
  const correct = ids.filter((id, i) => right.get(id) != null && answers[i] === right.get(id)).length;
  // Rounded down, like the assessment engine: 69.9 never passes a mark of 70.
  const score = Math.floor((correct * 100) / ids.length);
  const passed = score >= skill.passPercent;

  await prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    // Guarded: a claim removed mid-submit, or two hand-ins at once, write nothing.
    const { count } = await tx.userSkillProgress.updateMany({
      where: { userId, skillId: node.id, claimedLevel: { not: null }, placedAt: null, completedAt: null },
      data: { placementScore: score, ...(passed ? { placedAt: new Date() } : {}) },
    });
    if (count === 0) throw conflict('This check can no longer be handed in.');
  });
  // A miss reveals nothing: the score would show how close the guesses were.
  return passed ? { score, passed } : { score: null, passed };
}
