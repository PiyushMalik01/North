import { gleams, type GleamDef } from '@/data/platform/gleams';
import { traceNodes } from '@/data/platform/trace';
import type { Snapshot } from '@/lib/dashboard/metrics';

export interface GleamState {
  def: GleamDef;
  earned: boolean;
  /** 0-100 towards earning it, so a locked badge still shows you are moving. */
  progress: number;
  /** e.g. "3 of 7 days". */
  caption: string;
}

/**
 * Evaluate every gleam against real progress.
 *
 * `earnGleam()` existed on the store but nothing ever called it, so badges were
 * permanently locked. Deriving them means the trophy case is always correct,
 * including retroactively, and a locked badge can honestly show how close it is.
 */
export function earnedGleams(snap: Snapshot): GleamState[] {
  return gleams.map((def) => {
    const [have, need, unit] = measure(def, snap);
    const earned = have >= need;
    return {
      def,
      earned,
      progress: need > 0 ? Math.min(100, Math.round((have / need) * 100)) : 0,
      caption: earned ? def.desc : `${Math.min(have, need)} of ${need} ${unit}`,
    };
  });
}

function measure(def: GleamDef, snap: Snapshot): [number, number, string] {
  const rule = def.rule;
  switch (rule.kind) {
    case 'nodes':
      return [snap.nodes.done, rule.count, rule.count === 1 ? 'skill' : 'skills'];
    case 'streak':
      return [snap.bestStreak, rule.days, 'days'];
    case 'xp':
      return [snap.xp, rule.amount, 'xp'];
    case 'courses':
      return [snap.courses.completed.length, rule.count, rule.count === 1 ? 'course' : 'courses'];
    case 'proves':
      return [snap.proves.passed, rule.count, 'assessments'];
    case 'quests':
      return [snap.questsReady, rule.count, 'quests'];
    case 'minutes':
      return [snap.materials.minutesDone, rule.amount, 'minutes'];
    case 'branch': {
      const branch = snap.branches.find((b) => b.id === rule.branchId);
      const total = branch?.total ?? traceNodes.filter((n) => n.branchId === rule.branchId).length;
      return [branch?.done ?? 0, total, 'skills'];
    }
  }
}
