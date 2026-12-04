import { Prisma, type Friendship } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { resolveAvatar, type AvatarDescription } from '@/lib/avatar/parts';
import { badRequest, conflict, forbidden, notFound } from '@/lib/api/errors';

type Db = Prisma.TransactionClient;

// shortcut: 200 friends, move to a paged list and a raised cap when a real user nears it
export const MAX_FRIENDS = 200;
// shortcut: 30 pending outgoing requests, raise when asking people stops being spam-prone
export const MAX_PENDING_OUT = 30;
// shortcut: the newest 100 incoming requests are shown, add paging when someone has more
const MAX_INCOMING = 100;

export interface FriendPerson {
  id: string;
  name: string;
  avatar: AvatarDescription | null;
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

/** One lock per pair, so a request, an accept, a removal and a block of the same two people run in turn. */
export async function lockPair(tx: Db, a: string, b: string): Promise<void> {
  const { lowId, highId } = pairOf(a, b);
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`friend:${lowId}:${highId}`}))`;
}

export const personSelect = { id: true, name: true, profile: { select: { avatar: true } } } as const;
type PersonRow = Prisma.UserGetPayload<{ select: typeof personSelect }>;

export const person = (u: PersonRow): FriendPerson => ({
  id: u.id,
  name: u.name?.trim() || 'Learner',
  avatar: u.profile?.avatar ? resolveAvatar(u.profile.avatar) : null,
});

const otherOf = (row: Friendship, me: string) => (row.lowId === me ? row.highId : row.lowId);

/** Rows of `me` whose other side is an active person. */
const withActiveOther = (me: string): Prisma.FriendshipWhereInput => ({
  OR: [
    { lowId: me, high: { status: 'ACTIVE' } },
    { highId: me, low: { status: 'ACTIVE' } },
  ],
});

/** Ids of active, accepted friends, one indexed query. */
export async function friendIds(userId: string, db: Db | typeof prisma = prisma): Promise<string[]> {
  const rows = await db.friendship.findMany({
    where: { status: 'ACCEPTED', ...withActiveOther(userId) },
    select: { lowId: true, highId: true },
    take: MAX_FRIENDS + 1,
  });
  return rows.map((r) => (r.lowId === userId ? r.highId : r.lowId));
}

export async function listFriends(me: string): Promise<FriendList> {
  const read = async (where: Prisma.FriendshipWhereInput, take: number) => {
    const rows = await prisma.friendship.findMany({
      where: { ...withActiveOther(me), ...where },
      include: { low: { select: personSelect }, high: { select: personSelect } },
      orderBy: { createdAt: 'desc' },
      take,
    });
    // A learner deleted between Prisma's two queries comes back null; leave them out instead of failing the list.
    return rows.flatMap((r) => {
      const other: Parameters<typeof person>[0] | null = r.lowId === me ? r.high : r.low;
      return other ? [person(other)] : [];
    });
  };
  const [friends, incoming, outgoing] = await Promise.all([
    read({ status: 'ACCEPTED' }, MAX_FRIENDS),
    read({ status: 'PENDING', requesterId: { not: me } }, MAX_INCOMING),
    read({ status: 'PENDING', requesterId: me }, MAX_PENDING_OUT),
  ]);
  return { friends, incoming, outgoing };
}

/** The same words for either side being full, so it never says whose list it is. */
async function assertRoom(userId: string, db: Db): Promise<void> {
  const n = await db.friendship.count({
    where: { status: 'ACCEPTED', OR: [{ lowId: userId }, { highId: userId }] },
  });
  if (n >= MAX_FRIENDS) throw conflict('This request cannot be accepted right now');
}

async function acceptRow(tx: Db, row: Friendship, me: string): Promise<void> {
  await assertRoom(me, tx);
  await assertRoom(otherOf(row, me), tx);
  await tx.friendship.update({
    where: { id: row.id },
    data: { status: 'ACCEPTED', acceptedAt: new Date() },
  });
}

/** Ask someone to be a friend. Asking twice, or asking back, is not an error. */
export async function requestFriend(me: string, target: string): Promise<FriendState> {
  if (me === target) throw badRequest('You cannot add yourself');
  return prisma.$transaction(async (tx) => {
    await lockPair(tx, me, target);
    const user = await tx.user.findUnique({ where: { id: target }, select: { status: true } });
    // Someone who blocked me looks exactly like someone who does not exist.
    const blockedMe = await tx.userBlock.findFirst({ where: { blockerId: target, blockedId: me }, select: { id: true } });
    if (user?.status !== 'ACTIVE' || blockedMe) throw notFound('Person not found');
    const iBlocked = await tx.userBlock.findFirst({ where: { blockerId: me, blockedId: target }, select: { id: true } });
    if (iBlocked) throw forbidden('Unblock this person first');

    const row = await tx.friendship.findUnique({ where: { lowId_highId: pairOf(me, target) } });
    if (row) {
      if (row.status === 'ACCEPTED') return 'friends';
      if (row.requesterId === me) return 'outgoing';
      await acceptRow(tx, row, me); // they asked me first
      return 'friends';
    }
    const pending = await tx.friendship.count({ where: { requesterId: me, status: 'PENDING' } });
    if (pending >= MAX_PENDING_OUT) throw conflict('Too many pending requests');
    await assertRoom(me, tx);
    await tx.friendship.create({ data: { ...pairOf(me, target), requesterId: me } });
    return 'outgoing';
  });
}

/** Only the person who was asked can accept, and only while the asker is still active. */
export async function acceptFriend(me: string, other: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockPair(tx, me, other);
    const row = await tx.friendship.findUnique({
      where: { lowId_highId: pairOf(me, other) },
      include: { low: { select: { status: true } }, high: { select: { status: true } } },
    });
    const asker = row && (row.requesterId === row.lowId ? row.low : row.high);
    if (!row || row.status !== 'PENDING' || row.requesterId === me || asker?.status !== 'ACTIVE') {
      throw notFound('No request from that person');
    }
    await acceptRow(tx, row, me);
  });
}

/** Decline, cancel or unfriend: deleting the row also ends any duo on it. */
export async function removeFriend(me: string, other: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockPair(tx, me, other);
    const { count } = await tx.friendship.deleteMany({ where: pairOf(me, other) });
    if (count === 0) throw notFound('Not found');
  });
}
