import type { User } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { GET } from './route';
import { NO_PARAMS, createSkillTree, createUser, getRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { auraOf } from '@/lib/play/rules';
import { pairOf } from '@/lib/friends/service';
import { addMember, createCollege } from '@/test/db/college-members';

interface Row {
  id: string;
  name: string;
  value: number;
  rank: number;
  you: boolean;
  streak: number;
}

const get = (query = '') => GET(getRequest(`/api/leaderboard${query}`), NO_PARAMS);

async function board(viewer: User, query = '') {
  signInAs(viewer);
  return (await get(query)).json() as Promise<{
    rows: Row[];
    me: Row | null;
    optedIn: boolean;
    college: string | null;
    verified: boolean;
  }>;
}

const ids = (rows: Row[]) => rows.map((r) => r.id);

/** A learner with a profile; `points` is their community standing, the easiest value to seed. */
async function learner(
  opts: { optIn?: boolean; points?: number; college?: string | null; profile?: object } = {}
): Promise<User> {
  const user = await createUser();
  await prisma.user.update({
    where: { id: user.id },
    data: { socialPoints: opts.points ?? 0, college: opts.college ?? null },
  });
  await prisma.userProfile.create({
    data: { userId: user.id, leaderboardOptIn: opts.optIn ?? false, ...opts.profile },
  });
  return user;
}

const befriend = (a: User, b: User, status: 'ACCEPTED' | 'PENDING' = 'ACCEPTED') => {
  const { lowId, highId } = pairOf(a.id, b.id);
  return prisma.friendship.create({ data: { lowId, highId, requesterId: a.id, status } });
};

const ALL = '?scope=all&metric=contribution&range=all';

describe('GET /api/leaderboard', () => {
  it('needs a session', async () => {
    expect((await get()).status).toBe(401);
  });

  it('rejects a bad query instead of defaulting', async () => {
    const me = await learner();
    signInAs(me);
    for (const q of ['?scope=world', '?metric=xp', '?range=this-week', '?range=']) {
      expect((await get(q)).status, q).toBe(400);
    }
    expect((await get()).status).toBe(200);
  });

  it('rejects a repeated parameter', async () => {
    signInAs(await learner());
    for (const q of ['?scope=bogus&scope=all', '?scope=all&scope=all', '?metric=mastery&metric=mastery', '?range=all&range=week']) {
      expect((await get(q)).status, q).toBe(400);
    }
  });

  describe('friends scope', () => {
    it('lists the viewer and accepted friends at any value, never anyone else', async () => {
      const me = await learner({ points: 3 });
      const friend = await learner({ optIn: false, points: 9 });
      const quiet = await learner({ optIn: false });
      const stranger = await learner({ optIn: true, points: 50 });
      const pending = await learner({ optIn: true, points: 50 });
      const suspended = await learner({ optIn: true, points: 50 });
      await prisma.user.update({ where: { id: suspended.id }, data: { status: 'SUSPENDED' } });
      await befriend(me, friend);
      await befriend(me, quiet);
      await befriend(me, pending, 'PENDING');
      await befriend(me, suspended);

      const body = await board(me, '?metric=contribution&range=all');
      expect(body.rows.map((r) => [r.id, r.rank, r.value])).toEqual([
        [friend.id, 1, 9],
        [me.id, 2, 3],
        [quiet.id, 3, 0],
      ]);
      expect(ids(body.rows)).not.toContain(stranger.id);
      expect(body.me).toBeNull();
    });

    it('is the default and lists a lone viewer', async () => {
      const me = await learner();
      const body = await board(me);
      expect(ids(body.rows)).toEqual([me.id]);
      expect(body.rows[0]).toMatchObject({ value: 0, rank: 1, you: true });
    });

    it('shows the display streak: a lapsed one reads 0, a covered one is held', async () => {
      const day = 86_400_000;
      const me = await learner({
        profile: { dayStreak: 9, lastActiveDate: new Date(Date.now() - 30 * day) },
      });
      const covered = await learner({
        profile: { dayStreak: 6, streakFreezes: 1, lastActiveDate: new Date(Date.now() - 2 * day) },
      });
      await befriend(me, covered);
      const body = await board(me);
      const streak = (id: string) => body.rows.find((r) => r.id === id)!.streak;
      expect([streak(me.id), streak(covered.id)]).toEqual([0, 6]);
    });
  });

  describe('college and all scopes', () => {
    it('list only opted-in active learners, and the viewer only when opted in', async () => {
      const me = await learner({ optIn: true, points: 5 });
      const shown = await learner({ optIn: true, points: 8 });
      const hidden = await learner({ optIn: false, points: 99 });
      const suspended = await learner({ optIn: true, points: 99 });
      await prisma.user.update({ where: { id: suspended.id }, data: { status: 'SUSPENDED' } });
      const zero = await learner({ optIn: true });

      const body = await board(me, ALL);
      expect(body.rows.map((r) => [r.id, r.rank])).toEqual([
        [shown.id, 1],
        [me.id, 2],
      ]);
      expect(ids(body.rows)).not.toEqual(expect.arrayContaining([hidden.id, suspended.id, zero.id]));
      expect(body.optedIn).toBe(true);

      const outsider = await board(hidden, ALL);
      expect(outsider).toMatchObject({ optedIn: false, me: null });
      expect(ids(outsider.rows)).not.toContain(hidden.id);
    });

    it('matches the college ignoring case and surrounding spaces, and says it is unverified', async () => {
      const me = await learner({ optIn: true, points: 1, college: ' Nova College ' });
      const same = await learner({ optIn: true, points: 4, college: '\tnova college\n' });
      const other = await learner({ optIn: true, points: 9, college: 'Other College' });
      const none = await learner({ optIn: true, points: 9 });
      const shy = await learner({ optIn: false, points: 9, college: 'NOVA COLLEGE' });

      const body = await board(me, '?scope=college&metric=contribution&range=all');
      expect(ids(body.rows)).toEqual([same.id, me.id]);
      expect(ids(body.rows)).not.toEqual(expect.arrayContaining([other.id, none.id, shy.id]));
      expect(body).toMatchObject({ college: 'Nova College', verified: false });
    });

    it('uses a verified membership over the typed label, and lists only active members of that college', async () => {
      const college = await createCollege('nova.edu.in');
      const elsewhere = await createCollege('other.edu.in');
      const me = await learner({ optIn: true, points: 1, college: 'Typed Elsewhere' });
      const mate = await learner({ optIn: true, points: 4, college: 'Something else' });
      const pending = await learner({ optIn: true, points: 9, college: college.name });
      const labelOnly = await learner({ optIn: true, points: 9, college: college.name });
      const foreign = await learner({ optIn: true, points: 9 });
      await addMember(college.id, 'STUDENT', me.id);
      await addMember(college.id, 'TEACHER', mate.id);
      await addMember(elsewhere.id, 'STUDENT', foreign.id);
      await prisma.collegeMember.create({ data: { userId: pending.id, collegeId: college.id } });

      const body = await board(me, '?scope=college&metric=contribution&range=all');
      expect(ids(body.rows)).toEqual([mate.id, me.id]);
      expect(ids(body.rows)).not.toEqual(expect.arrayContaining([pending.id, labelOnly.id, foreign.id]));
      expect(body).toMatchObject({ college: college.name, verified: true });
    });

    it('keeps a viewer whose membership is still pending on the unverified label board', async () => {
      const college = await createCollege('pending.edu.in');
      const me = await learner({ optIn: true, points: 1, college: 'Typed Label' });
      await prisma.collegeMember.create({ data: { userId: me.id, collegeId: college.id } });
      const body = await board(me, '?scope=college&metric=contribution&range=all');
      expect(body).toMatchObject({ college: 'Typed Label', verified: false });
    });

    it('gives a viewer with no college an empty college board', async () => {
      const me = await learner({ optIn: true, points: 1 });
      await learner({ optIn: true, points: 4 });
      const body = await board(me, '?scope=college&metric=contribution&range=all');
      expect(body).toMatchObject({ rows: [], me: null, college: null, verified: false });
    });

    it('hide a blocked pair from each other in both directions, and rank only what is visible', async () => {
      const a = await learner({ optIn: true, points: 10 });
      const b = await learner({ optIn: true, points: 20 });
      const c = await learner({ optIn: true, points: 5 });
      const d = await learner({ optIn: true, points: 30 });
      await prisma.userBlock.create({ data: { blockerId: a.id, blockedId: b.id } });
      await prisma.userBlock.create({ data: { blockerId: d.id, blockedId: a.id } });

      const seenByA = await board(a, ALL);
      expect(seenByA.rows.map((r) => [r.id, r.rank])).toEqual([
        [a.id, 1],
        [c.id, 2],
      ]);
      const seenByB = await board(b, ALL);
      expect(seenByB.rows.map((r) => [r.id, r.rank])).toEqual([
        [d.id, 1],
        [b.id, 2],
        [c.id, 3],
      ]);
      const seenByC = await board(c, ALL);
      expect(ids(seenByC.rows)).toEqual([d.id, b.id, a.id, c.id]);
    });

    it('share a rank on a tie and skip the next one', async () => {
      const me = await learner({ optIn: true, points: 7 });
      const twin = await learner({ optIn: true, points: 7 });
      const low = await learner({ optIn: true, points: 2 });
      const body = await board(me, ALL);
      expect(body.rows.map((r) => r.rank)).toEqual([1, 1, 3]);
      expect(ids(body.rows).slice(2)).toEqual([low.id]);
      expect(new Set(ids(body.rows.slice(0, 2)))).toEqual(new Set([me.id, twin.id]));
    });

    it('cut at 25 and give a viewer outside the top a me row that agrees with the rank', async () => {
      const me = await learner({ optIn: true, points: 5 });
      for (let i = 0; i < 25; i++) await learner({ optIn: true, points: 10 });
      const body = await board(me, ALL);
      expect(body.rows).toHaveLength(25);
      expect(body.rows.every((r) => r.rank === 1)).toBe(true);
      expect(body.me).toMatchObject({ id: me.id, value: 5, rank: 26, you: true });
    });

    it('does not rank people at zero, and gives an opted-in viewer at zero no me row', async () => {
      const me = await learner({ optIn: true });
      const other = await learner({ optIn: true, points: 4 });
      await learner({ optIn: true });
      const body = await board(me, ALL);
      expect(ids(body.rows)).toEqual([other.id]);
      expect(body.me).toBeNull();
    });
  });

  describe('metrics', () => {
    const week = (now = '2026-12-09T10:00:00Z') => vi.useFakeTimers({ toFake: ['Date'], now: new Date(now) });

    it('mastery all-time is Aura in SQL and equals auraOf', async () => {
      const me = await learner();
      const { first, second, third } = await createSkillTree();
      const placed = (await createSkillTree()).first;
      const extra = await createSkillTree();
      const gone = (await createSkillTree()).first;
      await prisma.skillNode.update({ where: { id: gone.id }, data: { retiredAt: new Date() } });
      let n = 0;
      const pass = async (skillId: string, score: number, passed = true) => {
        const assessment = await prisma.assessment.create({
          data: { type: 'SKILL', title: `T${++n}`, description: 'd', skillId, difficulty: 'BEGINNER' },
        });
        await prisma.assessmentResult.create({
          data: { userId: me.id, assessmentId: assessment.id, score, maxScore: 100, timeSpent: 1, passed },
        });
      };
      const done = (skillId: string, completedAt: Date | null) =>
        prisma.userSkillProgress.create({ data: { userId: me.id, skillId, completedAt } });
      const when = new Date();
      await done(first.id, when);
      await done(second.id, when);
      await done(third.id, when);
      await done(placed.id, null);
      await done(extra.first.id, when);
      await done(extra.second.id, when);
      await done(gone.id, when);
      await pass(first.id, 87);
      await pass(second.id, 60);
      await pass(second.id, 95);
      await pass(second.id, 99, false);
      await pass(third.id, 72);
      await pass(placed.id, 100);
      await pass(extra.first.id, 75);
      await pass(extra.second.id, 85);
      await pass(gone.id, 100);
      const memory = (skillId: string, box: number, dimmedAt: Date | null) =>
        prisma.nodeMemory.create({ data: { userId: me.id, skillId, box, dueAt: when, dimmedAt } });
      await memory(first.id, 2, when);
      await memory(second.id, 3, null);
      await memory(extra.second.id, 1, null);
      await memory(gone.id, 4, null);

      const expected = auraOf([
        { score: 87, box: 2, dim: true },
        { score: 95, box: 3, dim: false },
        { score: 72, box: 0, dim: false },
        { score: 75, box: 0, dim: false },
        { score: 85, box: 1, dim: false },
      ]);
      expect(expected).toBe(29 + 8 + 11);
      const body = await board(me, '?metric=mastery&range=all');
      expect(body.rows[0]).toMatchObject({ id: me.id, value: expected });
    });

    it('mastery this week is proof xp plus echo answers, from Monday 00:00 IST, never below 0', async () => {
      week();
      try {
        const me = await learner();
        const sunk = await learner();
        await befriend(me, sunk);
        const log = (userId: string, action: string, xpEarned: number, at: string) =>
          prisma.activityLog.create({ data: { userId, action, xpEarned, createdAt: new Date(at) } });
        await log(me.id, 'assessment.passed', 400, '2026-12-06T18:29:59Z');
        await log(me.id, 'assessment.passed', 40, '2026-12-06T18:30:00Z');
        await log(me.id, 'assessment.attempted', 99, '2026-12-08T10:00:00Z');
        const echo = (userId: string, correct: boolean | null, at: string, kind: 'ECHO' | 'QUIZ' = 'ECHO', answer: object = {}) =>
          prisma.playPrompt.create({
            data: {
              userId, kind, ref: 'q', variant: 0, day: new Date('2026-12-08'), payload: {}, answer,
              correct, answeredAt: correct === null ? null : new Date(at),
            },
          });
        for (let i = 0; i < 3; i++) await echo(me.id, true, '2026-12-08T10:00:00Z');
        await echo(me.id, false, '2026-12-08T10:00:00Z');
        await echo(me.id, true, '2026-12-06T18:29:59Z');
        await echo(me.id, true, '2026-12-08T10:00:00Z', 'QUIZ');
        await echo(me.id, true, '2026-12-08T10:00:00Z', 'ECHO', { relight: true });
        await echo(me.id, null, '');
        await echo(sunk.id, false, '2026-12-08T10:00:00Z');

        const body = await board(me, '?metric=mastery&range=week');
        expect(body.rows.map((r) => [r.id, r.value])).toEqual([
          [me.id, 60],
          [sunk.id, 0],
        ]);
      } finally {
        vi.useRealTimers();
      }
    });

    it('consistency counts active IST days this week, and all-time is the longest streak', async () => {
      week();
      try {
        const me = await learner({ profile: { longestStreak: 11 } });
        const log = (xpEarned: number, at: string) =>
          prisma.activityLog.create({ data: { userId: me.id, action: 't', xpEarned, createdAt: new Date(at) } });
        await log(5, '2026-12-06T18:29:59Z');
        await log(5, '2026-12-06T18:30:00Z');
        await log(5, '2026-12-07T10:00:00Z');
        await log(5, '2026-12-08T10:00:00Z');
        await log(0, '2026-12-09T05:00:00Z');

        expect((await board(me, '?metric=consistency&range=week')).rows[0].value).toBe(2);
        expect((await board(me, '?metric=consistency&range=all')).rows[0].value).toBe(11);
      } finally {
        vi.useRealTimers();
      }
    });

    it('contribution all-time is social points and never shows below 0', async () => {
      const me = await learner({ points: -4 });
      const friend = await learner({ points: 6 });
      await befriend(me, friend);
      const body = await board(me, '?metric=contribution&range=all');
      expect(body.rows.map((r) => r.value)).toEqual([6, 0]);
    });

    it('contribution this week is awards plus net votes from other people, from Monday IST', async () => {
      week();
      try {
        const me = await learner();
        const [v1, v2, v3, old] = [await learner(), await learner(), await learner(), await learner()];
        const community = await prisma.community.create({
          data: { slug: `c-${Date.now()}`, name: 'C', description: 'd' },
        });
        const post = await prisma.post.create({
          data: { communityId: community.id, authorId: me.id, title: 't', body: 'b' },
        });
        const comment = await prisma.comment.create({ data: { postId: post.id, authorId: me.id, body: 'b' } });
        // Removed content earns nothing, including a live comment under a removed post.
        const gone = await prisma.post.create({
          data: { communityId: community.id, authorId: me.id, title: 't', body: 'b', removedAt: new Date() },
        });
        const underGone = await prisma.comment.create({ data: { postId: gone.id, authorId: me.id, body: 'b' } });
        const removedComment = await prisma.comment.create({
          data: { postId: post.id, authorId: me.id, body: 'b', removedAt: new Date() },
        });
        const at = (s: string) => new Date(s);
        await prisma.postVote.createMany({
          data: [
            { userId: v1.id, postId: post.id, value: 1, createdAt: at('2026-12-08T10:00:00Z') },
            { userId: v2.id, postId: post.id, value: 1, createdAt: at('2026-12-08T10:00:00Z') },
            { userId: v3.id, postId: post.id, value: -1, createdAt: at('2026-12-08T10:00:00Z') },
            { userId: me.id, postId: post.id, value: 1, createdAt: at('2026-12-08T10:00:00Z') },
            { userId: old.id, postId: post.id, value: 1, createdAt: at('2026-12-06T18:29:59Z') },
          ],
        });
        await prisma.commentVote.create({
          data: { userId: v1.id, commentId: comment.id, value: 1, createdAt: at('2026-12-06T18:30:00Z') },
        });
        const vote = (commentId: string) => ({ userId: v2.id, commentId, value: 1, createdAt: at('2026-12-08T10:00:00Z') });
        await prisma.commentVote.createMany({ data: [vote(underGone.id), vote(removedComment.id)] });
        await prisma.postVote.create({
          data: { userId: v2.id, postId: gone.id, value: 1, createdAt: at('2026-12-08T10:00:00Z') },
        });
        await prisma.award.createMany({
          data: [
            { giverId: v1.id, receiverId: me.id, postId: post.id, kind: 'HELPFUL', createdAt: at('2026-12-08T10:00:00Z') },
            { giverId: v2.id, receiverId: me.id, postId: post.id, kind: 'KIND', createdAt: at('2026-12-08T10:00:00Z') },
            { giverId: v3.id, receiverId: me.id, postId: post.id, kind: 'CLEAR', createdAt: at('2026-12-06T18:29:59Z') },
          ],
        });

        const body = await board(me, '?metric=contribution&range=week');
        // 2 awards (10) + posts +1 (the self vote and the old award are left out) + 1 comment vote.
        expect(body.rows[0]).toMatchObject({ id: me.id, value: 12 });
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it('never returns an email or part of one, even for a learner with no name', async () => {
    const me = await learner({ optIn: true, points: 1 });
    const nameless = await learner({ optIn: true, points: 2 });
    await prisma.user.update({ where: { id: nameless.id }, data: { name: null } });
    await befriend(me, nameless);
    signInAs(me);
    const all = await (await get(ALL)).text();
    const friends = await (await get('?metric=contribution&range=all')).text();
    for (const text of [all, friends]) {
      expect(text).not.toMatch(/@|test\.local|user\d+-/);
      expect(text).toContain('Learner');
    }
  });
});
