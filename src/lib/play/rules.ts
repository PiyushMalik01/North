/**
 * Pure maths for the play layer: no database, no Prisma import, so it can be
 * unit tested and imported by screen code.
 */

import type { Title } from '@/lib/play/types';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
/** India Standard Time is UTC+5:30 all year (no daylight saving). */
const IST_OFFSET_MS = 5.5 * HOUR_MS;

/** Practice XP a learner can earn in one play day, across every play card. */
export const PRACTICE_XP_CAP = 150;
/** An answer may arrive this long after its window, to cover network delay. */
export const GRACE_MS = 3_000;
/** Calm mode multiplies every answer window by this. */
export const CALM_FACTOR = 3;
/** Echo intervals in days, by box. */
export const ECHO_INTERVALS_DAYS = [1, 3, 7, 21, 60] as const;
/** An echo left this long past due counts one lapse. */
export const ECHO_LAPSE_MS = 48 * HOUR_MS;

/** The IST calendar day of `now`, as UTC midnight of that date (what a `@db.Date` column stores). */
export function playDay(now: Date): Date {
  return new Date(Math.floor((now.getTime() + IST_OFFSET_MS) / DAY_MS) * DAY_MS);
}

/** The instant the play day of `now` began (IST midnight). */
export function playDayStart(now: Date): Date {
  return new Date(playDay(now).getTime() - IST_OFFSET_MS);
}

/** `YYYY-MM-DD` of a play day. */
export const dayKey = (day: Date) => day.toISOString().slice(0, 10);

export const answerWindow = (baseMs: number, calm: boolean) =>
  calm ? baseMs * CALM_FACTOR : baseMs;

/** An untimed card (no window) is never late. */
export function isLate(issuedAt: Date, windowMs: number | null, now: Date): boolean {
  if (windowMs === null) return false;
  return now.getTime() > issuedAt.getTime() + windowMs + GRACE_MS;
}

/** What a card worth `xp` pays when `earned` was already paid today. */
export const capPay = (xp: number, earned: number) =>
  Math.max(0, Math.min(xp, PRACTICE_XP_CAP - earned));

export type Confidence = 'sure' | 'think' | 'guess';

/** Right answers in a row that light a dim node again. */
export const RELIGHT_RUN = 3;

/** Relight rounds are open on Sundays, IST (the play day, so the server clock decides). */
export const isRelightDay = (now: Date) => playDay(now).getUTCDay() === 0;

/**
 * The dim state after one echo event. A lapse that follows a lapse with no right
 * answer between dims the node (the first time is kept); a right answer adds to
 * the run and three relight it; a wrong relight answer only resets the run.
 * Dimming never touches the node's status, XP or prerequisites.
 */
export function dimAfter(
  mem: { lapses: number; rightInARow: number; dimmedAt: Date | null },
  event: 'lapse' | 'right' | 'wrong',
  now: Date
): { rightInARow: number; dimmedAt: Date | null } {
  if (event === 'lapse') {
    const dims = mem.rightInARow === 0 && mem.lapses >= 1;
    return { rightInARow: 0, dimmedAt: mem.dimmedAt ?? (dims ? now : null) };
  }
  if (event === 'wrong') return { rightInARow: 0, dimmedAt: mem.dimmedAt };
  const run = mem.rightInARow + 1;
  return { rightInARow: run, dimmedAt: run >= RELIGHT_RUN ? null : mem.dimmedAt };
}

/**
 * Whether an echo due at `dueAt` counts a lapse now: on a miss, or once it is
 * more than 48 hours overdue, and never twice for the same due date.
 */
export function lapses(
  mem: { dueAt: Date; lapseCountedFor: Date | null },
  missed: boolean,
  now: Date
): boolean {
  if (mem.lapseCountedFor?.getTime() === mem.dueAt.getTime()) return false;
  return missed || now.getTime() - mem.dueAt.getTime() > ECHO_LAPSE_MS;
}

/** The echo schedule after one recall at `now`. */
export function echoAfter(
  mem: {
    box: number;
    lapses: number;
    dueAt: Date;
    lapseCountedFor: Date | null;
    rightInARow: number;
    dimmedAt: Date | null;
  },
  correct: boolean,
  confidence: Confidence,
  now: Date
): {
  box: number;
  lapses: number;
  dueAt: Date;
  lastRecalledAt?: Date;
  rightInARow: number;
  dimmedAt: Date | null;
} {
  const lapsed = lapses(mem, !correct, now);
  const lapseCount = mem.lapses + (lapsed ? 1 : 0);
  const dim = dimAfter(mem, lapsed ? 'lapse' : correct ? 'right' : 'wrong', now);
  if (correct) {
    const box = Math.min(mem.box + 1, ECHO_INTERVALS_DAYS.length - 1);
    return {
      box,
      lapses: lapseCount,
      ...dim,
      dueAt: new Date(now.getTime() + ECHO_INTERVALS_DAYS[box] * DAY_MS),
      lastRecalledAt: now,
    };
  }
  // A confident miss is a misconception: bring it back sooner.
  const back = confidence === 'sure' ? 12 * HOUR_MS : DAY_MS;
  return { box: 0, lapses: lapseCount, ...dim, dueAt: new Date(now.getTime() + back) };
}

/** The first due date of a node passed at `completedAt`. */
export const firstEcho = (completedAt: Date) =>
  new Date(completedAt.getTime() + ECHO_INTERVALS_DAYS[0] * DAY_MS);

/** First echoes due now at most this many per day when old passes are backfilled. */
export const BACKFILL_PER_DAY = 3;

/**
 * First due dates for new echo rows, given their passes in `completedAt` order.
 * A due date already in the past is spread instead: three due now, the next
 * three a day later, and so on, so a backlog never lands at once.
 */
export function firstEchoes(completedAts: readonly Date[], now: Date): Date[] {
  let overdue = 0;
  return completedAts.map((at) => {
    const due = firstEcho(at);
    if (due > now) return due;
    return new Date(now.getTime() + Math.floor(overdue++ / BACKFILL_PER_DAY) * DAY_MS);
  });
}

/** Aura: a passed node is worth its best score and its recall box, halved while dim. */
export function auraOf(
  nodes: readonly { score: number; box: number; dim: boolean }[]
): number {
  return nodes.reduce((sum, n) => {
    const value = Math.round(n.score / 10) + 2 * n.box;
    return sum + (n.dim ? Math.floor(value / 2) : value);
  }, 0);
}

/** Sharp memory needs this many passed nodes. */
export const SHARP_MEMORY_NODES = 5;

/**
 * Every title, earned or not; derived, never stored. `memory` holds the box and
 * dim state of passed nodes (a node with no row counts box 0).
 */
export function titlesOf(
  passed: ReadonlySet<string>,
  branches: readonly { id: string; name: string; nodeIds: readonly string[] }[],
  memory: ReadonlyMap<string, { box: number; dim: boolean }>
): Title[] {
  const mem = [...passed].map((id) => memory.get(id) ?? { box: 0, dim: false });
  return [
    { id: 'first-proof', name: 'First proof', earned: passed.size >= 1 },
    ...branches.map((b) => ({
      id: `branch:${b.id}`,
      name: `${b.name} complete`,
      earned: b.nodeIds.length > 0 && b.nodeIds.every((id) => passed.has(id)),
    })),
    {
      id: 'sharp-memory',
      name: 'Sharp memory',
      earned: mem.length >= SHARP_MEMORY_NODES && mem.every((m) => !m.dim && m.box >= 2),
    },
  ];
}

/** Longest run of `true` in order. */
export function bestRun(hits: readonly boolean[]): number {
  let best = 0;
  let run = 0;
  for (const hit of hits) {
    run = hit ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** The run of `true` that ends the list. */
export function trailingRun(hits: readonly boolean[]): number {
  let run = 0;
  for (let i = hits.length - 1; i >= 0 && hits[i]; i--) run++;
  return run;
}

/** Deterministic random numbers in [0, 1) from a seed (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * Order candidates for a deal: refs not seen lately first, then a weighted
 * random draw where a weaker skill (more recent misses) weighs more.
 * Weighted sampling without replacement: key = u^(1/w), highest first.
 */
export function rankCandidates<T extends { ref: string; skillId: string | null }>(
  items: readonly T[],
  seen: ReadonlySet<string>,
  missRate: ReadonlyMap<string, number>,
  random: () => number = Math.random
): T[] {
  return items
    .map((item) => {
      const weight = 1 + 3 * (item.skillId ? (missRate.get(item.skillId) ?? 0) : 0);
      return { item, fresh: !seen.has(item.ref), key: random() ** (1 / weight) };
    })
    .sort((a, b) => Number(b.fresh) - Number(a.fresh) || b.key - a.key)
    .map((x) => x.item);
}
