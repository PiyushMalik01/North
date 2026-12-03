import { describe, expect, it, vi } from 'vitest';
import { buildSnapshot } from '@/lib/dashboard/metrics';
import { contentSeed } from '@/data/platform/content';
import type { QuestDTO } from '@/lib/quests/rules';
import { earnedGleams } from './gleam-rules';

vi.mock('@/data/platform/gleams', () => ({
  gleams: [{ id: 'q', name: 'Q', desc: 'd', how: 'h', rule: { kind: 'quests', count: 1 } }],
}));

const quest = (state: QuestDTO['state']): QuestDTO => ({
  key: state,
  title: 'Quest',
  description: '',
  reward: 10,
  period: 'daily',
  progress: 0,
  target: 1,
  state,
  resetsAt: null,
});

const earned = (state: QuestDTO['state'], questsClaimed = 0) =>
  earnedGleams(
    buildSnapshot({
      xp: 0,
      activity: {},
      tree: null,
      completedMaterialIds: [],
      completedCourseIds: [],
      quests: [quest(state)],
      streak: 0,
      courses: contentSeed.courses,
      materials: contentSeed.materials,
      today: '2026-08-20',
      questsClaimed,
    })
  )[0].earned;

describe('the quests gleam', () => {
  it('counts claims ever, so a claim from an earlier period still counts', () => {
    expect(earned('claimable')).toBe(false);
    expect(earned('open', 1)).toBe(true);
  });
});
