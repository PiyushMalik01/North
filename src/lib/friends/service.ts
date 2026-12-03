import { Prisma, type Friendship } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { blockedBetween, refused } from '@/lib/huddle/blocks';
import { badRequest, conflict, notFound } from '@/lib/api/errors';

type Db = Prisma.TransactionClient;

// shortcut: 200 friends, move to a paged list and a raised cap when a real user nears it
export const MAX_FRIENDS = 200;
// shortcut: 30 pending outgoing requests, raise when asking people stops being spam-prone
export const MAX_PENDING_OUT = 30;
const MAX_INCOMING = 100;

export interface FriendPerson {
  id: string;
  name: string;
  avatar: string | null;
}

export interface FriendList {
  friends: FriendPerson[];
  incoming: FriendPerson[];
  outgoing: FriendPerson[];
}

export type FriendState = 'friends' | 'outgoing';

/** A pair is stored once, in id order. */
export function pairOf(a: string, b: string): { lowId: string; highId: string } {
  return a < b ? { lowId: a, highId: b } : { lowId: b, highId: a };
}

const person = (u: { id: string; name: string | null; image: string | null }): FriendPerson => ({
  id: u.id,
  name: u.name?.trim() || 'Learner',
  avatar: u.image,
});

const otherOf = (row: Friendship, me: string) => (row.lowId === me ? row.highId : row.lowId);

/** Ids of accepted friends, one indexed query. */
export async function friendIds(userId: string, db: Db | typeof prisma = prisma): Promise<string[]> {
  const rows = await db.friendship.findMany({
    where: { status: 'ACCEPTED', OR: [{ lowId: userId }, { highId: userId }] },
    select: { lowId: true, highId: true },
    take: MAX_FRIENDS + 1,
  });
  return rows.map((r) => (r.lowId === userId ? r.highId : r.lowId));
}

export async function listFriends(me: string): Promise<FriendList> {
  const rows = await prisma.friendship.findMany({
    where: { OR: [{ lowId: me }, { highId: me }] },
    include: {
      low: { select: { id: true, name: true, image: true } },
      high: { select: { id: true, name: true, image: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: MAX_FRIENDS + MAX_PENDING_OUT + MAX_INCOMING,
  });
  const out: FriendList = { friends: [], incoming: [], outgoing: [] };
  for (const r of rows) {
    const other = person(r.lowId === me ? r.high : r.low);
    if (r.status === 'ACCEPTED') out.friends.push(other);
    else (r.requesterId === me ? out.outgoing : out.incoming).push(other);
  }
  return out;
}

async function assertRoom(userId: string, db: Db): Promise<void> {
  const n = await db.friendship.count({
    where: { status: 'ACCEPTED', OR: [{ lowId: userId }, { highId: userId }] },
  });
  if (n >= MAX_FRIENDS) throw conflict('Friend limit reached');
}

/** Accept a pending row for `me`; false when it is gone or `me` was the asker. */
async function acceptRow(row: Friendship, me: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await assertRoom(me, tx);
    await assertRoom(otherOf(row, me), tx);
    const { count } = await tx.friendship.updateMany({
      where: { id: row.id, status: 'PENDING', requesterId: { not: me } },
      data: { status: 'ACCEPTED', acceptedAt: new Date() },
    });
    return count === 1;
  });
}

/** Ask someone to be a friend. Asking twice, or asking back, is not an error. */
export async function requestFriend(me: string, target: string): Promise<FriendState> {
  if (me === target) throw badRequest('You cannot add yourself');
  const user = await prisma.user.findUnique({ where: { id: target }, select: { status: true } });
  if (user?.status !== 'ACTIVE') throw notFound('Person not found');
  if (await blockedBetween(me, target)) throw refused();

  const pair = pairOf(me, target);
  // Retry: a later pass sees the row a simultaneous request created or accepted.
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await prisma.friendship.findUnique({ where: { lowId_highId: pair } });
    if (row) {
      if (row.status === 'ACCEPTED' || row.requesterId === me) {
        return row.status === 'ACCEPTED' ? 'friends' : 'outgoing';
      }
      if (await acceptRow(row, me)) return 'friends';
      continue; // the other person cancelled in between: ask afresh
    }
    const pending = await prisma.friendship.count({ where: { requesterId: me, status: 'PENDING' } });
    if (pending >= MAX_PENDING_OUT) throw conflict('Too many pending requests');
    await assertRoom(me, prisma);
    try {
      await prisma.friendship.create({ data: { ...pair, requesterId: me } });
      return 'outgoing';
    } catch (err) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) throw err;
    }
  }
  throw conflict('Try again');
}

/** Only the person who was asked can accept. */
export async function acceptFriend(me: string, other: string): Promise<void> {
  const row = await prisma.friendship.findUnique({ where: { lowId_highId: pairOf(me, other) } });
  if (!row || row.status !== 'PENDING' || row.requesterId === me) throw notFound('No request from that person');
  if (!(await acceptRow(row, me))) throw notFound('No request from that person');
}

/** Decline, cancel or unfriend: deleting the row also ends any duo on it. */
export async function removeFriend(me: string, other: string): Promise<void> {
  const { count } = await prisma.friendship.deleteMany({ where: pairOf(me, other) });
  if (count === 0) throw notFound('Not found');
}
