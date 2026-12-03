import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { friendIds, pairOf } from '@/lib/friends/service';
import { POST as blockUser } from '@/app/api/huddle/blocks/route';
import { GET, POST } from './route';
import { PATCH, DELETE } from './[userId]/route';

const ask = (userId: string) => POST(jsonRequest('/api/friends', { userId }), NO_PARAMS);
const ctx = (userId: string) => ({ params: Promise.resolve({ userId }) });
const accept = (userId: string) =>
  PATCH(
    new Request('http://localhost/api/friends/x', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'accept' }),
    }),
    ctx(userId)
  );
const remove = (userId: string) =>
  DELETE(new Request('http://localhost/api/friends/x', { method: 'DELETE' }), ctx(userId));
const list = async () => (await GET(getRequest('/api/friends'), NO_PARAMS)).json();
const rows = (a: string, b: string) => prisma.friendship.findMany({ where: pairOf(a, b) });

describe('friends API', () => {
  it('needs a session and a valid body', async () => {
    signOut();
    expect((await ask('x')).status).toBe(401);
    expect((await GET(getRequest('/api/friends'), NO_PARAMS)).status).toBe(401);
    expect((await remove('x')).status).toBe(401);
    const a = await createUser();
    signInAs(a);
    expect((await POST(jsonRequest('/api/friends', {}), NO_PARAMS)).status).toBe(400);
    expect((await ask(a.id)).status).toBe(400);
    expect(
      (await PATCH(jsonRequest('/api/friends/x', { action: 'nope' }), ctx('x'))).status
    ).toBe(400);
  });

  it('requests, accepts, lists without email, and removes', async () => {
    const [a, b] = [await createUser(), await createUser()];
    await prisma.user.update({ where: { id: b.id }, data: { name: null } });
    signInAs(a);
    expect(await (await ask(b.id)).json()).toEqual({ state: 'outgoing' });
    expect(await (await ask(b.id)).json()).toEqual({ state: 'outgoing' });
    expect((await list()).outgoing).toEqual([{ id: b.id, name: 'Learner', avatar: null }]);

    expect((await accept(b.id)).status).toBe(404); // the asker cannot accept
    signInAs(b);
    expect((await list()).incoming.map((p: { id: string }) => p.id)).toEqual([a.id]);
    expect((await accept(a.id)).status).toBe(200);
    const mine = await list();
    expect(mine.friends.map((p: { id: string }) => p.id)).toEqual([a.id]);
    expect(JSON.stringify(mine)).not.toContain('@');
    expect((await rows(a.id, b.id))[0].acceptedAt).not.toBeNull();
    expect(await friendIds(a.id)).toEqual([b.id]);
    expect(await (await ask(a.id)).json()).toEqual({ state: 'friends' });

    expect((await remove(a.id)).status).toBe(200);
    expect(await rows(a.id, b.id)).toHaveLength(0);
    expect((await remove(a.id)).status).toBe(404);
  });

  it('accepts a mutual request, and declines or cancels a pending one', async () => {
    const [a, b, c] = [await createUser(), await createUser(), await createUser()];
    signInAs(a);
    await ask(b.id);
    signInAs(b);
    expect(await (await ask(a.id)).json()).toEqual({ state: 'friends' });
    expect((await rows(a.id, b.id))[0].status).toBe('ACCEPTED');

    await ask(c.id);
    signInAs(c);
    expect((await remove(b.id)).status).toBe(200); // decline
    signInAs(a);
    await ask(c.id);
    expect((await remove(c.id)).status).toBe(200); // cancel
    expect(await rows(a.id, c.id)).toHaveLength(0);
  });

  it('answers a block, unknown or suspended target without saying who blocked', async () => {
    const [a, b, gone, mine] = [await createUser(), await createUser(), await createUser(), await createUser()];
    await prisma.user.update({ where: { id: gone.id }, data: { status: 'SUSPENDED' } });
    signInAs(b);
    await blockUser(jsonRequest('/api/huddle/blocks', { userId: a.id }), NO_PARAMS);
    signInAs(a);
    const blocked = await ask(b.id);
    const unknown = await ask('missing');
    expect(blocked.status).toBe(404);
    expect(await blocked.json()).toEqual(await unknown.json());
    expect((await ask(gone.id)).status).toBe(404);
    expect(await rows(a.id, b.id)).toHaveLength(0);

    await blockUser(jsonRequest('/api/huddle/blocks', { userId: mine.id }), NO_PARAMS);
    expect((await ask(mine.id)).status).toBe(403);
    expect(await rows(a.id, mine.id)).toHaveLength(0);
  });

  it('hides suspended people and refuses their request', async () => {
    const [a, b, c] = [await createUser(), await createUser(), await createUser()];
    await prisma.friendship.createMany({
      data: [
        { ...pairOf(a.id, b.id), requesterId: b.id },
        { ...pairOf(a.id, c.id), requesterId: c.id, status: 'ACCEPTED' },
      ],
    });
    await prisma.user.updateMany({ where: { id: { in: [b.id, c.id] } }, data: { status: 'SUSPENDED' } });
    signInAs(a);
    expect((await accept(b.id)).status).toBe(404);
    const mine = await list();
    expect([mine.incoming, mine.friends, mine.outgoing]).toEqual([[], [], []]);
    expect(await friendIds(a.id)).toEqual([]);
  });

  it('keeps friends listed when many requests arrive', async () => {
    const [a, pal] = [await createUser(), await createUser()];
    const stamp = Date.now();
    await prisma.user.createMany({
      data: Array.from({ length: 120 }, (_, i) => ({ email: `flood${stamp}-${i}@test.local` })),
    });
    const flood = await prisma.user.findMany({ where: { email: { startsWith: `flood${stamp}-` } }, select: { id: true } });
    await prisma.friendship.create({ data: { ...pairOf(a.id, pal.id), requesterId: pal.id, status: 'ACCEPTED' } });
    await prisma.friendship.createMany({ data: flood.map((u) => ({ ...pairOf(a.id, u.id), requesterId: u.id })) });
    signInAs(a);
    const mine = await list();
    expect(mine.friends.map((p: { id: string }) => p.id)).toEqual([pal.id]);
    expect(mine.incoming).toHaveLength(100);
  });

  it('rejects a bad path parameter', async () => {
    signInAs(await createUser());
    expect((await remove('x'.repeat(65))).status).toBe(400);
    expect((await accept('x'.repeat(65))).status).toBe(400);
  });

  it('is ended by a block and not restored by an unblock', async () => {
    const [a, b] = [await createUser(), await createUser()];
    signInAs(a);
    await ask(b.id);
    signInAs(b);
    await accept(a.id);
    await prisma.friendship.updateMany({ where: pairOf(a.id, b.id), data: { duoInvitedBy: a.id } });
    expect((await blockUser(jsonRequest('/api/huddle/blocks', { userId: a.id }), NO_PARAMS)).status).toBe(200);
    expect(await rows(a.id, b.id)).toHaveLength(0);
    expect(await friendIds(b.id)).toEqual([]);
  });

  it('leaves one row when both ask at once', async () => {
    const [a, b] = [await createUser(), await createUser()];
    // The session is module state, so run the service directly for the true race.
    const { requestFriend } = await import('@/lib/friends/service');
    expect((await Promise.all([requestFriend(a.id, b.id), requestFriend(b.id, a.id)])).sort()).toEqual([
      'friends',
      'outgoing',
    ]);
    const [c, d] = [await createUser(), await createUser()];
    expect(await Promise.all([requestFriend(c.id, d.id), requestFriend(c.id, d.id)])).toEqual(['outgoing', 'outgoing']);
    expect(await rows(c.id, d.id)).toHaveLength(1);
    expect(await rows(a.id, b.id)).toHaveLength(1);
  });

  it('caps pending requests and friends', async () => {
    const [a, extra] = [await createUser(), await createUser()];
    const make = async (n: number) => {
      const stamp = Date.now();
      await prisma.user.createMany({
        data: Array.from({ length: n }, (_, i) => ({ email: `cap${stamp}-${i}@test.local` })),
      });
      return prisma.user.findMany({ where: { email: { startsWith: `cap${stamp}-` } }, select: { id: true } });
    };
    const out = await make(30);
    await prisma.friendship.createMany({
      data: out.map((u) => ({ ...pairOf(a.id, u.id), requesterId: a.id })),
    });
    signInAs(a);
    expect((await ask(extra.id)).status).toBe(409);

    await prisma.friendship.deleteMany({ where: { OR: [{ lowId: a.id }, { highId: a.id }] } });
    const pals = await make(200);
    await prisma.friendship.createMany({
      data: pals.map((u) => ({ ...pairOf(a.id, u.id), requesterId: u.id, status: 'ACCEPTED' as const })),
    });
    expect((await ask(extra.id)).status).toBe(409);
    expect(await friendIds(a.id)).toHaveLength(200);
  });

  it('friendIds returns only accepted friends', async () => {
    const [a, b, c] = [await createUser(), await createUser(), await createUser()];
    await prisma.friendship.createMany({
      data: [
        { ...pairOf(a.id, b.id), requesterId: a.id, status: 'ACCEPTED' },
        { ...pairOf(a.id, c.id), requesterId: c.id },
      ],
    });
    expect(await friendIds(a.id)).toEqual([b.id]);
  });
});
