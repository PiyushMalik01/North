/**
 * Progress maths and shapes with no server dependencies.
 *
 * This is deliberately separate from `service.ts`, which imports Prisma. The
 * client progress store needs the level curve and the snapshot type; importing
 * them from the service pulled the `pg` driver into the browser bundle.
 */

import { dayKey, playDay } from '@/lib/play/rules';

/** XP needed per level. A flat curve keeps the arithmetic legible. */
export const XP_PER_LEVEL = 500;

export const levelFromXp = (xp: number) => Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;

export const xpIntoLevel = (xp: number) =>
  Math.round(((Math.max(0, xp) % XP_PER_LEVEL) / XP_PER_LEVEL) * 100);

/** XP still to earn before the next level. */
export const xpToNextLevel = (xp: number) => XP_PER_LEVEL - (Math.max(0, xp) % XP_PER_LEVEL);

const RANKS: { min: number; name: string }[] = [
  { min: 0, name: 'Newcomer' },
  { min: 500, name: 'Explorer' },
  { min: 1500, name: 'Navigator' },
  { min: 3000, name: 'Pathfinder' },
  { min: 6000, name: 'Cartographer' },
  { min: 10_000, name: 'Northbound' },
];

export function rankFromXp(xp: number): string {
  let name = RANKS[0].name;
  for (const r of RANKS) if (xp >= r.min) name = r.name;
  return name;
}

/** IST calendar day, the one day rule (see `playDay`). A fixed frame, so streaks do not drift with travel. */
export function dayIndex(date: Date): number {
  return Math.round(playDay(date).getTime() / 86_400_000);
}

/** Streaks last active before this instant keep the UTC-day grace in `streakGap`. */
const IST_SWITCH_GRACE_UNTIL = new Date('2026-12-15T00:00:00Z');

/** Most freezes a learner can hold, and the streak length that earns one. */
export const MAX_FREEZES = 2;
export const FREEZE_EVERY = 7;

/** IST days from `lastActive` to `now`; the one gap both the writer and the reader use. */
function streakGap(lastActive: Date, now: Date): number {
  const gap = dayIndex(now) - dayIndex(lastActive);
  // Streaks earned on UTC days survive the switch: two IST days apart but on
  // consecutive UTC days. Delete this branch and the constant after the grace date.
  const utcGap =
    Math.floor(now.getTime() / 86_400_000) - Math.floor(lastActive.getTime() / 86_400_000);
  return gap === 2 && utcGap === 1 && lastActive < IST_SWITCH_GRACE_UNTIL ? 1 : gap;
}

export interface StreakState {
  streak: number;
  freezes: number;
  longest: number;
  lastActive: Date | null;
}

/**
 * The streak state after an activity at `now`.
 *
 * Same day: unchanged. Yesterday: +1. A longer gap: each missed day spends one
 * freeze if enough are held (the streak continues, frozen days add nothing),
 * otherwise back to 1 and no freeze is spent. Reaching a multiple of 7 earns a
 * freeze while fewer than two are held.
 */
export function advanceStreak(
  { streak, freezes, longest, lastActive }: StreakState,
  now: Date
): { streak: number; freezes: number; longest: number; frozenDays: string[]; earnedFreeze: boolean } {
  const gap = lastActive ? streakGap(lastActive, now) : Infinity;
  if (lastActive && gap <= 0) {
    // already counted today
    const same = Math.max(streak, 1);
    return { streak: same, freezes, longest: Math.max(longest, same), frozenDays: [], earnedFreeze: false };
  }
  const missed = lastActive ? gap - 1 : 0;
  const frozenDays: string[] = [];
  let next = 1;
  let held = freezes;
  if (lastActive && missed <= freezes) {
    next = streak + 1;
    held -= missed;
    const last = dayIndex(lastActive);
    for (let i = 1; i <= missed; i++) frozenDays.push(dayKey(new Date((last + i) * 86_400_000)));
  }
  const earnedFreeze = next % FREEZE_EVERY === 0 && held < MAX_FREEZES;
  if (earnedFreeze) held += 1;
  return { streak: next, freezes: held, longest: Math.max(longest, next), frozenDays, earnedFreeze };
}

/**
 * The streak a screen should show at `now`: the stored value while the learner
 * was active today or yesterday, or while held freezes still cover every missed
 * day so far; otherwise 0. `advanceStreak` continues exactly the streaks this shows.
 */
export function displayStreak(
  { streak, freezes, lastActive }: Pick<StreakState, 'streak' | 'freezes' | 'lastActive'>,
  now: Date
): number {
  if (!lastActive) return 0;
  return streakGap(lastActive, now) - 1 <= freezes ? streak : 0;
}

export type AttributeKey = 'depth' | 'execution' | 'consistency' | 'collaboration' | 'clarity';

export type Attributes = Record<AttributeKey, number>;

/** A profile that has not been through onboarding has no signal, so the axes
 *  read as unknown rather than as a flattering mid-range guess. */
export const NEUTRAL_ATTRIBUTES: Attributes = {
  depth: 0,
  execution: 0,
  consistency: 0,
  collaboration: 0,
  clarity: 0,
};

export interface ProgressSnapshot {
  xp: number;
  level: number;
  xpIntoLevel: number;
  rank: string;
  /** The streak to show now (0 once it has lapsed), not the stored value. */
  streakDays: number;
  longestStreak: number;
  streakFreezes: number;
  goal: string | null;
  onboardingCompleted: boolean;
  attributes: Attributes;
  completedMaterialIds: string[];
  completedCourseIds: string[];
}

/** The zero snapshot handed to anonymous callers, so the UI has a real shape to
 *  render instead of inventing one. */
export const EMPTY_PROGRESS: ProgressSnapshot = {
  xp: 0,
  level: 1,
  xpIntoLevel: 0,
  rank: RANKS[0].name,
  streakDays: 0,
  longestStreak: 0,
  streakFreezes: 0,
  goal: null,
  onboardingCompleted: false,
  attributes: { ...NEUTRAL_ATTRIBUTES },
  completedMaterialIds: [],
  completedCourseIds: [],
};
