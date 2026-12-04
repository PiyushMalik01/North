'use client';

import { useLoad } from '@/components/perch/api';
import { bossRow } from '@/lib/assessments/sitting';
import type { BossEntry } from '@/lib/assessments/types';

interface BossOutcomeProps {
  attemptId: string;
  /** Where the learner came from (the runner's address carries it); the fallback when the entry no longer holds this attempt. */
  branch: string | null;
  tree: string | null;
  passed: boolean;
}

/** After a boss sitting: when the next try opens, or the defeat on record. Says nothing if the entry cannot be found. */
export function BossOutcome({ attemptId, branch, tree, passed }: BossOutcomeProps) {
  const { data } = useLoad<{ bosses: BossEntry[] }>('/api/boss');
  const entry = data?.bosses.find(
    (b) => b.attemptId === attemptId || (branch !== null && b.branch.slug === branch && b.tree === tree)
  );
  // A pass is a defeat; a miss shows the cooldown from the server.
  if (!entry || (!passed && entry.state !== 'cooling')) return null;
  return <p className="mt-2 text-[13px] font-semibold leading-[1.5]">{bossRow(entry).text}</p>;
}
