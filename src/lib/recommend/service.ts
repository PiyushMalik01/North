import { prisma } from '@/lib/prisma';
import { readTrees } from '@/lib/skills/service';
import type { SkillDifficulty } from '@/lib/skills/types';
import { buildPlan, type Plan } from './plan';
import { rankRecommendations, type Recommendation } from './rank';

export interface TrackEntry {
  nodeId: string;
  slug: string;
  name: string;
  state: string;
}

export interface RecommendationsPayload {
  recommendations: Recommendation[];
  track: TrackEntry[];
}

const LEVEL: Record<string, SkillDifficulty> = {
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
};

/** The learner's trees and profile: the one read both the ranking and the plan start from. */
type Trees = Awaited<ReturnType<typeof readTrees>>;

async function readInputs(userId: string, known?: Trees | Promise<Trees>) {
  const [trees, profile, levels] = await Promise.all([
    known ?? readTrees(userId),
    prisma.userProfile.findUnique({
      where: { userId },
      select: { interests: true, track: true, weeklyHours: true },
    }),
    prisma.userSkillProgress.findMany({
      where: { userId, claimedLevel: { not: null } },
      select: { skillId: true, claimedLevel: true },
    }),
  ]);

  const nodes = trees.flatMap((t) => t.nodes);
  const claimed: Record<string, SkillDifficulty> = {};
  for (const l of levels) if (l.claimedLevel) claimed[l.skillId] = LEVEL[l.claimedLevel];

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const track = (profile?.track ?? []).flatMap((id) => {
    const n = byId.get(id);
    return n ? [{ nodeId: n.id, slug: n.slug, name: n.name, state: n.state }] : [];
  });

  return {
    track,
    weeklyHours: profile?.weeklyHours ?? null,
    rank: {
      nodes,
      branches: trees.flatMap((t) => t.branches),
      interests: profile?.interests ?? [],
      track: track.map((t) => t.nodeId),
      claimed,
    },
  };
}

/**
 * Reads the learner's trees and profile, then ranks. No rules live here.
 * Pass `trees` (or the promise of them) when the caller already read them.
 */
export async function loadRecommendations(
  userId: string,
  limit = 5,
  trees?: Trees | Promise<Trees>
): Promise<RecommendationsPayload> {
  const { track, rank } = await readInputs(userId, trees);
  return { recommendations: rankRecommendations({ ...rank, limit }), track };
}

/** The learner's 1, 3 and 6 month roadmap. */
export async function loadPlan(userId: string): Promise<Plan> {
  const { rank, weeklyHours } = await readInputs(userId);
  return buildPlan({ ...rank, weeklyHours });
}
