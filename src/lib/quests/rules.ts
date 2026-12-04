import { dayIndex } from '@/lib/progress/shared';
import { playDayStart } from '@/lib/play/rules';

/**
 * Which quests exist and what finishes them. Nothing here touches Prisma, so
 * the browser can import the types. A quest row with no entry here is ignored.
 */

export type QuestPeriod = 'daily' | 'weekly' | 'once';
export type QuestMetric =
  | 'lessons'
  | 'testsSat'
  | 'testsPassed'
  | 'activeDays'
  | 'skillsProven'
  | 'runs'
  | 'echoesRight'
  | 'oneShotsSolved';
export type QuestState = 'open' | 'claimable' | 'claimed';

interface QuestRule {
  period: QuestPeriod;
  metric: QuestMetric;
  target: number;
}

export const QUEST_RULES: Record<string, QuestRule> = {
  'daily-lessons': { period: 'daily', metric: 'lessons', target: 2 },
  'daily-test': { period: 'daily', metric: 'testsSat', target: 1 },
  'weekly-lessons': { period: 'weekly', metric: 'lessons', target: 8 },
  'weekly-active-days': { period: 'weekly', metric: 'activeDays', target: 4 },
  'weekly-pass-test': { period: 'weekly', metric: 'testsPassed', target: 1 },
  'weekly-runs': { period: 'weekly', metric: 'runs', target: 3 },
  'weekly-echoes': { period: 'weekly', metric: 'echoesRight', target: 10 },
  'weekly-one-shots': { period: 'weekly', metric: 'oneShotsSolved', target: 3 },
  'prove-first-skill': { period: 'once', metric: 'skillsProven', target: 1 },
  'prove-five-skills': { period: 'once', metric: 'skillsProven', target: 5 },
};

export interface QuestDTO {
  key: string;
  title: string;
  description: string;
  reward: number;
  period: QuestPeriod;
  progress: number;
  target: number;
  state: QuestState;
  /** ISO time the period rolls over, or null for a quest that never resets. */
  resetsAt: string | null;
}

const DAY_MS = 86_400_000;

/**
 * The current period, on the same IST day the streak uses so the two never
 * disagree. Bounds are real instants: IST midnight. Weeks start on Monday (day 0 was a Thursday). `once` has no bounds.
 */
export function periodBounds(
  period: QuestPeriod,
  now: Date
): { start: Date | null; end: Date | null } {
  if (period === 'once') return { start: null, end: null };
  const today = dayIndex(now);
  const first = period === 'daily' ? today : today - ((today + 3) % 7);
  const length = period === 'daily' ? 1 : 7;
  return {
    start: playDayStart(new Date(first * DAY_MS)),
    end: playDayStart(new Date((first + length) * DAY_MS)),
  };
}

/** Claimed when the last claim falls inside the current period. */
export function stateOf(
  progress: number,
  target: number,
  claimedAt: Date | null,
  start: Date | null
): QuestState {
  if (claimedAt && (!start || claimedAt >= start)) return 'claimed';
  return progress >= target ? 'claimable' : 'open';
}
