import { prisma } from '@/lib/prisma';
import { readTrees } from '@/lib/skills/service';
import type { SkillDifficulty } from '@/lib/skills/types';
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

/** Reads the learner's trees and profile, then ranks. No rules live here. */
export async function loadRecommendations(userId: string, limit = 5): Promise<RecommendationsPayload> {
  const [trees, profile, levels] = await Promise.all([
    readTrees(userId),
    prisma.userProfile.findUnique({ where: { userId }, select: { interests: true, track: true } }),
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
    recommendations: rankRecommendations({
      nodes,
      branches: trees.flatMap((t) => t.branches),
      interests: profile?.interests ?? [],
      track: track.map((t) => t.nodeId),
      claimed,
      limit,
    }),
    track,
  };
}
