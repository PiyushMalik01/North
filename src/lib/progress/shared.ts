/**
 * Progress maths and shapes with no server dependencies.
 *
 * This is deliberately separate from `service.ts`, which imports Prisma. The
 * client progress store needs the level curve and the snapshot type; importing
 * them from the service pulled the `pg` driver into the browser bundle.
 */

import { playDay } from '@/lib/play/rules';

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

/** Streaks last active before this instant keep the UTC-day grace in `nextStreak`. */
const IST_SWITCH_GRACE_UNTIL = new Date('2026-12-15T00:00:00Z');

/**
 * The streak after an activity at `now`.
 *
 * Same day: unchanged. Yesterday: +1. Any longer gap: back to 1.
 */
export function nextStreak(previous: number, lastActive: Date | null, now: Date): number {
  if (!lastActive) return 1;
  const gap = dayIndex(now) - dayIndex(lastActive);
  if (gap <= 0) return Math.max(previous, 1); // already counted today
  if (gap === 1) return previous + 1;
  // Streaks earned on UTC days survive the switch: two IST days apart but on
  // consecutive UTC days. Delete this branch and the constant after the grace date.
  const utcGap =
    Math.floor(now.getTime() / 86_400_000) - Math.floor(lastActive.getTime() / 86_400_000);
  if (gap === 2 && utcGap === 1 && lastActive < IST_SWITCH_GRACE_UNTIL) return previous + 1;
  return 1; // missed at least one day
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
  streakDays: number;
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
  goal: null,
  onboardingCompleted: false,
  attributes: { ...NEUTRAL_ATTRIBUTES },
  completedMaterialIds: [],
  completedCourseIds: [],
};
