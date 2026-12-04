import { describe, expect, it } from 'vitest';
import type { User } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { NO_PARAMS, createCourse, createUser, getRequest, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { POST as startThread } from './threads/route';
import { GET as board } from './threads/[id]/progress/route';
import { PATCH as setSharing } from './threads/[id]/sharing/route';
import { POST as addMembers, DELETE as removeMember } from './threads/[id]/members/route';
import { POST as blockUser } from './blocks/route';
import { GET as listThreads } from './threads/route';
import { POST as sendMessage } from './threads/[id]/messages/route';

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const send = (url: string, method: string, body: unknown) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
const add = (id: string, userIds: string[]) =>
  addMembers(jsonRequest(`/api/huddle/threads/${id}/members`, { userIds }), params(id));
const remove = (id: string, userId: string) =>
  removeMember(send(`/api/huddle/threads/${id}/members`, 'DELETE', { userId }), params(id));
const share = (id: string, on: boolean) =>
  setSharing(send(`/api/huddle/threads/${id}/sharing`, 'PATCH', { share: on }), params(id));
const getBoard = (id: string) => board(getRequest('/x'), params(id));

async function hub(extra = 1, share = true) {
  const owner = await createUser();
  const others = await Promise.all(Array.from({ length: extra }, () => createUser()));
  signInAs(owner);
  const res = await startThread(
    jsonRequest('/api/huddle/threads', { userIds: others.map((o) => o.id), name: 'Crew', group: true, share }),
    NO_PARAMS,
  );
  return { owner, others, id: ((await res.json()) as { id: string }).id };
}

const profile = (u: User, dayStreak: number) =>
  prisma.userProfile.create({ data: { userId: u.id, dayStreak, lastActiveDate: new Date() } });
const DAY = 86_400_000;
/** Always inside the current UTC week, and never in the future. */
const thisWeek = () => new Date();
/** Always before this week's Monday. */
const lastWeek = () => new Date(Date.now() - 8 * DAY);

describe('hub board', () => {
  it('keeps non-members and direct chats out', async () => {
    const { id } = await hub();
    signInAs(await createUser());
    expect((await getBoard(id)).status).toBe(403);

    const a = await createUser();
    const b = await createUser();
    signInAs(a);
    const dm = (await (await startThread(jsonRequest('/x', { userIds: [b.id] }), NO_PARAMS)).json()) as { id: string };
    expect((await getBoard(dm.id)).status).toBe(400);
  });

  it('shows a private member with no figures and counts only this week for a sharing one', async () => {
    const { owner, others, id } = await hub();
    await profile(owner, 4);
    await profile(others[0], 9);
    await prisma.activityLog.createMany({
      data: [
        { userId: owner.id, action: 'lesson.completed', xpEarned: 50, createdAt: thisWeek() },
        { userId: owner.id, action: 'assessment.passed', xpEarned: 100, createdAt: thisWeek() },
        { userId: owner.id, action: 'assessment.attempted', xpEarned: 0, createdAt: thisWeek() },
        { userId: owner.id, action: 'assessment.passed', xpEarned: 100, createdAt: lastWeek() },
        { userId: others[0].id, action: 'assessment.passed', xpEarned: 900, createdAt: thisWeek() },
      ],
    });
    const course = await createCourse({ materials: 2 });
    await prisma.userMaterialProgress.createMany({
      data: [
        { userId: owner.id, materialId: course.materials[0].id, completedAt: thisWeek() },
        { userId: owner.id, materialId: course.materials[1].id, completedAt: lastWeek() },
      ],
    });

    const body = await (await getBoard(id)).json();
    const mine = body.members.find((m: { id: string }) => m.id === owner.id);
    expect(mine).toMatchObject({ shares: true, isOwner: true, xp: 150, streak: 4, lessons: 1, testsPassed: 1, activeToday: true });
    const hidden = body.members.find((m: { id: string }) => m.id === others[0].id);
    expect(Object.keys(hidden).sort()).toEqual(['id', 'isOwner', 'name', 'shares']);
    expect(hidden.shares).toBe(false);
    expect(body.team).toEqual({ xp: 150, testsPassed: 1, sharing: 1, total: 2 });
  });

  it('shows a lapsed streak as 0 and one covered by a freeze as held', async () => {
    const { owner, others, id } = await hub();
    const old = new Date(Date.now() - 2 * 86_400_000);
    await prisma.userProfile.create({
      data: { userId: owner.id, dayStreak: 9, streakFreezes: 0, lastActiveDate: new Date(Date.now() - 30 * 86_400_000) },
    });
    await prisma.userProfile.create({
      data: { userId: others[0].id, dayStreak: 6, streakFreezes: 1, lastActiveDate: old },
    });
    signInAs(others[0]);
    expect((await share(id, true)).status).toBe(200);
    const body = await (await getBoard(id)).json();
    const streak = (uid: string) => body.members.find((m: { id: string }) => m.id === uid).streak;
    expect([streak(owner.id), streak(others[0].id)]).toEqual([0, 6]);
  });

  it('adds a member to the team line once they share', async () => {
    const { others, id } = await hub();
    await profile(others[0], 2);
    await prisma.activityLog.create({
      data: { userId: others[0].id, action: 'assessment.passed', xpEarned: 40, createdAt: thisWeek() },
    });
    signInAs(others[0]);
    expect((await share(id, true)).status).toBe(200);
    expect((await (await getBoard(id)).json()).team).toMatchObject({ xp: 40, testsPassed: 1, sharing: 2 });
  });
});

describe('board access', () => {
  it('turns a removed member away at once', async () => {
    const { others, id } = await hub();
    await remove(id, others[0].id);
    signInAs(others[0]);
    expect((await getBoard(id)).status).toBe(403);
  });

  it('drops a member numbers from the JSON when they stop sharing', async () => {
    const { others, id } = await hub();
    signInAs(others[0]);
    await share(id, true);
    const keys = async () =>
      Object.keys((await (await getBoard(id)).json()).members.find((m: { id: string }) => m.id === others[0].id));
    expect(await keys()).toContain('xp');
    await share(id, false);
    expect(await keys()).not.toContain('xp');
  });
});

describe('sharing', () => {
  it('is off for the creator unless they chose it', async () => {
    const { id } = await hub(1, false);
    expect(await prisma.threadParticipant.count({ where: { threadId: id, sharesProgress: true } })).toBe(0);
  });

  it('is on for a creator who chose it, off for the rest, and flips only the caller', async () => {
    const { owner, others, id } = await hub(2);
    const rows = () => prisma.threadParticipant.findMany({ where: { threadId: id } });
    expect((await rows()).filter((r) => r.sharesProgress).map((r) => r.userId)).toEqual([owner.id]);
    signInAs(others[0]);
    await share(id, true);
    expect((await rows()).filter((r) => r.sharesProgress).map((r) => r.userId).sort()).toEqual(
      [owner.id, others[0].id].sort(),
    );
    await share(id, false);
    expect((await rows()).filter((r) => r.sharesProgress)).toHaveLength(1);
  });

  it('does not share a member added later', async () => {
    const { others, id } = await hub();
    const late = await createUser();
    expect((await add(id, [late.id, others[0].id])).status).toBe(200);
    const row = await prisma.threadParticipant.findFirstOrThrow({ where: { threadId: id, userId: late.id } });
    expect(row.sharesProgress).toBe(false);
  });
});

describe('hub members', () => {
  it('lets only the owner add or remove', async () => {
    const { others, id } = await hub();
    const extra = await createUser();
    signInAs(others[0]);
    expect((await add(id, [extra.id])).status).toBe(403);
    expect((await remove(id, others[0].id)).status).toBe(403);
  });

  it('removes a member and refuses removing yourself', async () => {
    const { owner, others, id } = await hub();
    expect((await remove(id, owner.id)).status).toBe(400);
    expect((await remove(id, others[0].id)).status).toBe(200);
    expect(await prisma.threadParticipant.count({ where: { threadId: id } })).toBe(1);
  });

  it('stops at twelve, also when two adds race', async () => {
    const { id } = await hub(9); // 10 members
    const four = await Promise.all([1, 2, 3, 4].map(() => createUser()));
    const results = await Promise.all([add(id, [four[0].id, four[1].id]), add(id, [four[2].id, four[3].id])]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await prisma.threadParticipant.count({ where: { threadId: id } })).toBe(12);
  });

  it('answers the neutral 403 for a blocked pair', async () => {
    const { owner, id } = await hub();
    const stranger = await createUser();
    signInAs(stranger);
    await blockUser(jsonRequest('/api/huddle/blocks', { userId: owner.id }), NO_PARAMS);
    signInAs(owner);
    const res = await add(id, [stranger.id]);
    expect(res.status).toBe(403);
    expect(JSON.stringify(await res.json())).toContain('You cannot do that.');
    expect(await prisma.threadParticipant.count({ where: { threadId: id } })).toBe(2);
  });

  it('answers 401 without a session on each new route', async () => {
    const { id } = await hub();
    signOut();
    expect((await getBoard(id)).status).toBe(401);
    expect((await share(id, true)).status).toBe(401);
    expect((await add(id, ['u'])).status).toBe(401);
    expect((await remove(id, 'u')).status).toBe(401);
  });
});

describe('a group of two is closed by a block like a direct chat', () => {
  const send = (id: string) =>
    sendMessage(jsonRequest(`/api/huddle/threads/${id}/messages`, { body: 'hi' }), params(id));
  const listIds = async () =>
    ((await (await listThreads(getRequest('/x'), NO_PARAMS)).json()) as { id: string }[]).map((t) => t.id);

  it('when made with two people', async () => {
    const { owner, others, id } = await hub();
    signInAs(others[0]);
    await blockUser(jsonRequest('/api/huddle/blocks', { userId: owner.id }), NO_PARAMS);
    expect((await send(id)).status).toBe(403);
    expect(await listIds()).not.toContain(id);
    signInAs(owner);
    expect((await send(id)).status).toBe(403);
  });

  it('when a larger group shrinks to two, but not while three remain', async () => {
    const { owner, others, id } = await hub(2);
    signInAs(others[0]);
    await blockUser(jsonRequest('/api/huddle/blocks', { userId: owner.id }), NO_PARAMS);
    expect((await send(id)).status).toBe(201);
    expect(await listIds()).toContain(id);
    signInAs(owner);
    await remove(id, others[1].id);
    expect((await send(id)).status).toBe(403);
    signInAs(others[0]);
    expect(await listIds()).not.toContain(id);
  });
});
