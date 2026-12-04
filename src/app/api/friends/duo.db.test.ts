import { afterEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { pairOf } from '@/lib/friends/service';
import { inviteDuo } from '@/lib/friends/duo';
import { POST as blockUser } from '@/app/api/huddle/blocks/route';
import { DELETE as unfriend } from './[userId]/route';
import { GET as listRoute } from './duos/route';
import { POST as invite, DELETE as end } from './[userId]/duo/route';

const ctx = (userId: string) => ({ params: Promise.resolve({ userId }) });
const post = (id: string) => invite(new Request('http://localhost/x', { method: 'POST' }), ctx(id));
const del = (id: string) => end(new Request('http://localhost/x', { method: 'DELETE' }), ctx(id));
const list = async () => (await listRoute(getRequest('/api/friends/duos'), NO_PARAMS)).json();
const row = (a: string, b: string) => prisma.friendship.findUniqueOrThrow({ where: { lowId_highId: pairOf(a, b) } });

async function friends(a: string, b: string, duo: Record<string, unknown> = {}) {
  await prisma.friendship.create({ data: { ...pairOf(a, b), requesterId: a, status: 'ACCEPTED', ...duo } });
}
const SINCE = new Date('2026-11-01T00:00:00Z');
const active = (inviter: string) => ({ duoInvitedBy: inviter, duoSince: SINCE });

afterEach(() => vi.useRealTimers());

describe('duo streaks API', () => {
  it('needs a session', async () => {
    signOut();
    expect((await post('x')).status).toBe(401);
    expect((await del('x')).status).toBe(401);
    expect((await listRoute(getRequest('/api/friends/duos'), NO_PARAMS)).status).toBe(401);
  });

  it('refuses a person who is not an accepted friend, the same as an unknown one', async () => {
    const [a, b, c] = [await createUser(), await createUser(), await createUser()];
    await prisma.friendship.create({ data: { ...pairOf(a.id, b.id), requesterId: a.id } });
    signInAs(a);
    const pending = await post(b.id);
    expect(pending.status).toBe(404);
    expect(await pending.json()).toEqual(await (await post(c.id)).json());
    expect((await post(a.id)).status).toBe(404);
  });

  it('invites, lets only the invited person accept, and lists both sides', async () => {
    const [a, b] = [await createUser(), await createUser()];
    await friends(a.id, b.id);
    signInAs(a);
    expect(await (await post(b.id)).json()).toEqual({ state: 'invited' });
    expect(await (await post(b.id)).json()).toEqual({ state: 'invited' }); // not an accept
    expect((await row(a.id, b.id)).duoSince).toBeNull();
    expect((await list()).duos[0]).toMatchObject({ state: 'invited', friend: { id: b.id } });
    signInAs(b);
    expect((await list()).duos[0]).toMatchObject({ state: 'incoming', friend: { id: a.id } });
    expect(await (await post(a.id)).json()).toEqual({ state: 'active' });
    expect((await row(a.id, b.id)).duoSince).not.toBeNull();
    expect(await (await post(a.id)).json()).toEqual({ state: 'active' });
    const mine = await list();
    expect(mine.duos[0]).toMatchObject({ state: 'active', streak: 0, bothToday: false });
    expect(JSON.stringify(mine)).not.toContain('@');
  });

  it('declines, cancels and ends', async () => {
    const [a, b, c] = [await createUser(), await createUser(), await createUser()];
    await friends(a.id, b.id, { duoInvitedBy: a.id });
    await friends(a.id, c.id, active(c.id));
    signInAs(b);
    expect((await del(a.id)).status).toBe(200); // decline
    signInAs(a);
    expect((await del(b.id)).status).toBe(404); // nothing left
    expect((await del(c.id)).status).toBe(200); // end
    expect(await row(a.id, c.id)).toMatchObject({ duoInvitedBy: null, duoSince: null, status: 'ACCEPTED' });
    await post(b.id);
    expect((await del(b.id)).status).toBe(200); // cancel
  });

  it('is ended by unfriending and by blocking', async () => {
    const [a, b, c] = [await createUser(), await createUser(), await createUser()];
    await friends(a.id, b.id, active(a.id));
    await friends(a.id, c.id, active(a.id));
    signInAs(a);
    expect((await unfriend(new Request('http://localhost/x', { method: 'DELETE' }), ctx(b.id))).status).toBe(200);
    expect((await blockUser(jsonRequest('/api/huddle/blocks', { userId: c.id }), NO_PARAMS)).status).toBe(200);
    expect((await list()).duos).toEqual([]);
  });

  it('caps active duos for either person, without saying whose', async () => {
    const [a, b, ...others] = await Promise.all(Array.from({ length: 10 }, () => createUser()));
    for (const o of others.slice(0, 3)) await friends(a.id, o.id, active(a.id));
    await friends(a.id, b.id, { duoInvitedBy: b.id });
    signInAs(a);
    const mine = await post(b.id);
    expect(mine.status).toBe(409);
    signInAs(b);
    await del(a.id);
    await post(a.id);
    signInAs(a);
    const theirs = await post(b.id);
    expect(theirs.status).toBe(409);
    expect(await theirs.json()).toEqual(await mine.json());
    // The invited person is the full one.
    const [c, d] = [others[3], others[4]];
    for (const o of [others[5], others[6], others[7]]) await friends(d.id, o.id, active(d.id));
    await friends(c.id, d.id, { duoInvitedBy: c.id });
    signInAs(d);
    expect((await post(c.id)).status).toBe(409);
  });

  it('does not count a duo with a suspended friend toward the cap', async () => {
    const [a, b, ...others] = await Promise.all(Array.from({ length: 5 }, () => createUser()));
    for (const o of others) await friends(a.id, o.id, active(a.id));
    await prisma.user.update({ where: { id: others[0].id }, data: { status: 'SUSPENDED' } });
    await friends(b.id, a.id, { duoInvitedBy: b.id });
    signInAs(a);
    expect(await (await post(b.id)).json()).toEqual({ state: 'active' });
  });

  it('cannot pass the cap with two accepts at once', async () => {
    const [a, b, c, x, y] = await Promise.all(Array.from({ length: 5 }, () => createUser()));
    for (const o of [x, y]) await friends(a.id, o.id, active(a.id));
    await friends(b.id, a.id, { duoInvitedBy: b.id });
    await friends(c.id, a.id, { duoInvitedBy: c.id });
    const results = await Promise.allSettled([inviteDuo(a.id, b.id), inviteDuo(a.id, c.id)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await prisma.friendship.count({ where: { duoSince: { not: null }, OR: [{ lowId: a.id }, { highId: a.id }] } })).toBe(3);
  });

  it('turns two invites sent at once in opposite directions into one active duo', async () => {
    const [a, b] = [await createUser(), await createUser()];
    await friends(a.id, b.id);
    const states = await Promise.all([inviteDuo(a.id, b.id), inviteDuo(b.id, a.id)]);
    expect([...states].sort()).toEqual(['active', 'invited']);
    expect((await row(a.id, b.id)).duoSince).not.toBeNull();
  });

  it('counts a day both played, bucketed by the IST day', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-04T10:00:00Z')); // IST 2026-12-04
    const [a, b] = [await createUser(), await createUser()];
    await friends(a.id, b.id, { duoInvitedBy: a.id, duoSince: new Date('2026-12-04T00:00:00Z') });
    const answered = (userId: string, answeredAt: string) =>
      prisma.playPrompt.create({
        data: { userId, kind: 'QUIZ', ref: 'q', variant: 0, day: new Date('2026-12-04T00:00:00Z'), payload: {}, answer: {}, answeredAt: new Date(answeredAt) },
      });
    await answered(a.id, '2026-12-04T18:29:59Z'); // IST 23:59:59 on the 4th
    await answered(b.id, '2026-12-04T18:30:00Z'); // IST 00:00:00 on the 5th
    signInAs(a);
    expect((await list()).duos[0]).toMatchObject({ streak: 0, bothToday: false, meToday: true, friendToday: false });
    await answered(b.id, '2026-12-04T03:00:00Z'); // IST 08:30 on the 4th
    expect((await list()).duos[0]).toMatchObject({ streak: 1, bothToday: true, meToday: true, friendToday: true });
  });
});
