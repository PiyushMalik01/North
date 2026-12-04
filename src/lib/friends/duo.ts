import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { conflict, notFound } from '@/lib/api/errors';
import { dayKey, playDay, playDayStart } from '@/lib/play/rules';
import { lockPair, pairOf, person, personSelect, type FriendPerson } from '@/lib/friends/service';

type Db = Prisma.TransactionClient;

const DAY_MS = 86_400_000;
// shortcut: 3 active duos each, raise when people ask for more and the list query still stays bounded
export const MAX_DUOS = 3;
// shortcut: invites shown are the newest 30, add paging when someone has more
const MAX_DUO_INVITES = 30;
// shortcut: streaks look back 366 days, store a running count when a streak can pass a year
const LOOKBACK_DAYS = 366;

export interface DuoState {
  streak: number;
  bothToday: boolean;
  repairedDay: string | null;
  repairAvailable: boolean;
}

const shift = (key: string, days: number) => dayKey(new Date(Date.parse(key) + days * DAY_MS));
/** The Monday of the IST week a day key is in. */
const weekOf = (key: string) => shift(key, -((new Date(Date.parse(key)).getUTCDay() + 6) % 7));

/** The duo streak from two sets of play-day keys. Pure: the caller decides what "played" means. */
export function duoState(a: ReadonlySet<string>, b: ReadonlySet<string>, since: string, today: string): DuoState {
  const both = (d: string) => a.has(d) && b.has(d);
  // A repair is earned by playing together on 5 of the 7 days before the missed day.
  const earned = (d: string) => {
    let n = 0;
    for (let i = 1; i <= 7; i++) {
      const k = shift(d, -i);
      if (k >= since && both(k)) n++;
    }
    return n >= 5;
  };
  const bothToday = both(today);
  const usedWeeks = new Set<string>();
  let streak = 0;
  let repairedDay: string | null = null;
  // Today is still open until both have played: it neither counts nor breaks.
  for (let d = bothToday ? today : shift(today, -1); d >= since; d = shift(d, -1)) {
    if (both(d)) streak++;
    // A repair bridges one day, never two in a row: both neighbours must have counted.
    else if (earned(d) && !usedWeeks.has(weekOf(d)) && d > since && both(shift(d, -1)) && (both(shift(d, 1)) || shift(d, 1) === today)) {
      usedWeeks.add(weekOf(d));
      repairedDay ??= d;
    } else break;
  }
  if (streak === 0) repairedDay = null;
  return { streak, bothToday, repairedDay, repairAvailable: !usedWeeks.has(weekOf(today)) && earned(today) };
}

/** One lock per person, so two accepts for different friends cannot both pass the cap. */
async function lockPeople(tx: Db, a: string, b: string): Promise<void> {
  for (const id of [a, b].sort()) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`duo:${id}`}))`;
  }
}

/** Duos the person can see: the same rows listDuos shows, so a 409 always has something to explain it. */
const activeCount = (tx: Db, id: string) =>
  tx.friendship.count({
    where: {
      duoSince: { not: null },
      OR: [
        { lowId: id, high: { status: 'ACTIVE' } },
        { highId: id, low: { status: 'ACTIVE' } },
      ],
    },
  });

export type DuoInviteState = 'invited' | 'active';

/** Invite a friend, or accept their invite. Asking twice is not an error. */
export async function inviteDuo(me: string, other: string): Promise<DuoInviteState> {
  if (me === other) throw notFound('Not found');
  return prisma.$transaction(async (tx) => {
    await lockPair(tx, me, other);
    await lockPeople(tx, me, other);
    const row = await tx.friendship.findUnique({
      where: { lowId_highId: pairOf(me, other) },
      include: { low: { select: { status: true } }, high: { select: { status: true } } },
    });
    if (!row || row.status !== 'ACCEPTED' || row.low.status !== 'ACTIVE' || row.high.status !== 'ACTIVE') {
      throw notFound('Not found');
    }
    if (row.duoSince) return 'active';
    if (row.duoInvitedBy === me) return 'invited';
    if (row.duoInvitedBy === null) {
      await tx.friendship.update({ where: { id: row.id }, data: { duoInvitedBy: me } });
      return 'invited';
    }
    const [mine, theirs] = await Promise.all([activeCount(tx, me), activeCount(tx, other)]);
    if (mine >= MAX_DUOS || theirs >= MAX_DUOS) throw conflict('This streak cannot start right now');
    await tx.friendship.update({ where: { id: row.id }, data: { duoSince: playDay(new Date()) } });
    return 'active';
  });
}

/** Decline an invite, cancel mine, or end an active duo. */
export async function endDuo(me: string, other: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockPair(tx, me, other);
    const { count } = await tx.friendship.updateMany({
      where: { ...pairOf(me, other), duoInvitedBy: { not: null } },
      data: { duoInvitedBy: null, duoSince: null },
    });
    if (count === 0) throw notFound('Not found');
  });
}

export interface DuoView {
  friend: FriendPerson;
  state: 'invited' | 'incoming' | 'active';
  since: string | null;
  streak: number;
  bothToday: boolean;
  meToday: boolean;
  friendToday: boolean;
  repairedDay: string | null;
  repairAvailable: boolean;
}

/** Days each person played a card (answered a prompt, or guessed the Daily One-Shot), as IST day keys. */
async function playedDays(ids: string[], from: Date): Promise<Map<string, Set<string>>> {
  // A guess leaves createdAt (the first one) and finishedAt (the last); the prompt leaves answeredAt.
  const rows = await prisma.$queryRaw<{ userId: string; day: string }[]>`
    SELECT DISTINCT "userId", to_char(t + interval '5 hours 30 minutes', 'YYYY-MM-DD') AS day
    FROM (
      SELECT "userId", "answeredAt" AS t FROM "PlayPrompt"
        WHERE "userId" IN (${Prisma.join(ids)}) AND "answeredAt" >= ${from}
      UNION ALL
      SELECT "userId", "createdAt" FROM "DailyPuzzleAttempt"
        WHERE "userId" IN (${Prisma.join(ids)}) AND "createdAt" >= ${from}
      UNION ALL
      SELECT "userId", "finishedAt" FROM "DailyPuzzleAttempt"
        WHERE "userId" IN (${Prisma.join(ids)}) AND "finishedAt" >= ${from}
    ) x`;
  const out = new Map<string, Set<string>>(ids.map((id) => [id, new Set<string>()]));
  for (const r of rows) out.get(r.userId)?.add(r.day);
  return out;
}

export async function listDuos(me: string, now = new Date()): Promise<DuoView[]> {
  const rows = await prisma.friendship.findMany({
    where: {
      status: 'ACCEPTED',
      duoInvitedBy: { not: null },
      OR: [
        { lowId: me, high: { status: 'ACTIVE' } },
        { highId: me, low: { status: 'ACTIVE' } },
      ],
    },
    include: { low: { select: personSelect }, high: { select: personSelect } },
    orderBy: [{ duoSince: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
    take: MAX_DUOS + MAX_DUO_INVITES,
  });
  const active = rows.filter((r) => r.duoSince);
  const today = playDay(now);
  const todayKey = dayKey(today);
  const played = active.length
    ? await playedDays(
        [me, ...active.map((r) => (r.lowId === me ? r.highId : r.lowId))],
        // shortcut: bounded by the oldest duo and by LOOKBACK_DAYS
        playDayStart(new Date(Math.max(Math.min(...active.map((r) => r.duoSince!.getTime())), today.getTime() - LOOKBACK_DAYS * DAY_MS)))
      )
    : null;
  return rows.map((r) => {
    const mineFirst = r.lowId === me;
    const friend = person(mineFirst ? r.high : r.low);
    const base = { friend, since: r.duoSince ? dayKey(r.duoSince) : null };
    if (!r.duoSince || !played) {
      return { ...base, state: r.duoInvitedBy === me ? 'invited' : 'incoming', streak: 0, bothToday: false, meToday: false, friendToday: false, repairedDay: null, repairAvailable: false };
    }
    const mine = played.get(me)!;
    const theirs = played.get(friend.id)!;
    return {
      ...base,
      state: 'active',
      ...duoState(mine, theirs, base.since!, todayKey),
      meToday: mine.has(todayKey),
      friendToday: theirs.has(todayKey),
    };
  });
}
