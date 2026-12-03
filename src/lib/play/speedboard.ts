import { prisma } from '@/lib/prisma';
import { friendIds, MAX_FRIENDS, person, personSelect, type FriendPerson } from '@/lib/friends/service';
import { periodBounds } from '@/lib/quests/rules';
import { playDay } from '@/lib/play/rules';

/** The week's Daily One-Shot among the viewer and their accepted friends. Never part of a profile. */

export interface SpeedRow extends FriendPerson {
  solved: number;
  tries: number;
  /** Total time on solved puzzles. Null for a calm learner, and for someone with nothing solved. */
  seconds: number | null;
  calm: boolean;
  rank: number;
  you: boolean;
}

interface Entry {
  solved: number;
  tries: number;
  ms: number;
  calm: boolean;
}

/** Strictly better: more solved, then fewer tries, then less time, which a calm learner never has compared. */
const beats = (a: Entry, b: Entry) =>
  a.solved !== b.solved
    ? a.solved > b.solved
    : a.tries !== b.tries
      ? a.tries < b.tries
      : !a.calm && !b.calm && a.ms < b.ms;

/** Competition ranking: one plus the number strictly ahead, so ties share a rank. */
export const rankOf = (entries: readonly Entry[]): number[] =>
  entries.map((e) => 1 + entries.filter((o) => beats(o, e)).length);

/** Three queries: friends, the people, and the week's solved attempts. At most 201 learners (the friend list can hold one more than the cap). */
export async function readSpeedBoard(userId: string, now = new Date()): Promise<SpeedRow[]> {
  const ids = [userId, ...(await friendIds(userId)).slice(0, MAX_FRIENDS)];
  const { start, end } = periodBounds('weekly', now);
  const [users, attempts] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: ids } },
      select: { ...personSelect, profile: { select: { avatar: true, calmMode: true } } },
    }),
    prisma.dailyPuzzleAttempt.findMany({
      where: {
        userId: { in: ids },
        solved: true,
        finishedAt: { not: null },
        // `day` is a date column: the Monday and the next Monday as dates.
        puzzle: { kind: 'PREDICT', day: { gte: playDay(start!), lt: playDay(end!) } },
      },
      select: { userId: true, tries: true, createdAt: true, finishedAt: true },
    }),
  ]);
  const totals = new Map<string, { solved: number; tries: number; ms: number }>();
  for (const a of attempts) {
    const t = totals.get(a.userId) ?? { solved: 0, tries: 0, ms: 0 };
    t.solved += 1;
    t.tries += a.tries;
    t.ms += a.finishedAt!.getTime() - a.createdAt.getTime();
    totals.set(a.userId, t);
  }
  // shortcut: calm is the learner's mode now, not at each guess (it is not stored per guess), fine until it is.
  const entries = users.map((u) => {
    const t = totals.get(u.id) ?? { solved: 0, tries: 0, ms: 0 };
    return { u, ...t, calm: u.profile?.calmMode ?? false };
  });
  const ranks = rankOf(entries);
  return entries
    .map((e, i) => ({
      ...person(e.u),
      solved: e.solved,
      tries: e.tries,
      seconds: e.calm || e.solved === 0 ? null : Math.round(e.ms / 1000),
      calm: e.calm,
      rank: ranks[i],
      you: e.u.id === userId,
    }))
    .sort((a, b) => a.rank - b.rank || Number(b.you) - Number(a.you) || a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1));
}
