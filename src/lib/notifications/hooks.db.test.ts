import { afterEach, describe, expect, it, vi } from 'vitest';
import * as service from './service';
import { decideCollege } from '@/lib/colleges/catalog';
import { approveMember } from '@/lib/colleges/membership-admin';
import { applyToTeach, decideApplication } from '@/lib/colleges/teachers';
import { closeJudging } from '@/lib/challenges/judging';
import { answer, markHelpful } from '@/lib/doubts/answers';
import { createUser } from '@/test/db/helpers';
import { addMember, addPending, createCollege } from '@/test/db/college-members';
import { createChallenge } from '@/test/db/challenges';
import { prisma } from '@/lib/prisma';

const rows = (key: string) => prisma.notification.findMany({ where: { key } });

/** Run the action with `notify` broken: the action must still succeed and write nothing. */
async function whenNotifyThrows(key: string, action: () => Promise<unknown>) {
  const spy = vi.spyOn(service, 'notify').mockRejectedValue(new Error('inbox down'));
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(action()).resolves.not.toThrow();
  expect(spy).toHaveBeenCalled();
  expect(await rows(key)).toHaveLength(0);
}

afterEach(() => vi.restoreAllMocks());

describe('college decided', () => {
  const pendingCollege = async () => {
    const requester = await createUser();
    const c = await prisma.college.create({ data: { slug: `p-${Date.now()}`, name: 'P College', status: 'PENDING', requestedById: requester.id } });
    return { requester, c, admin: await createUser('ADMIN') };
  };
  it('tells the requester once', async () => {
    const { requester, c, admin } = await pendingCollege();
    await decideCollege(admin.id, c.id, 'APPROVED');
    const got = await rows(`college:decided:${c.id}`);
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ userId: requester.id, link: '/huddle/college' });
  });
  it('survives a notify failure', async () => {
    const { c, admin } = await pendingCollege();
    await whenNotifyThrows(`college:decided:${c.id}`, () => decideCollege(admin.id, c.id, 'REJECTED'));
    expect((await prisma.college.findUniqueOrThrow({ where: { id: c.id } })).status).toBe('REJECTED');
  });
});

describe('membership approved', () => {
  it('tells the member once', async () => {
    const c = await createCollege('m.edu.in');
    const admin = await addMember(c.id, 'COLLEGE_ADMIN');
    const m = await addPending(c.id);
    await approveMember(admin.id, c.id, m.id);
    expect(await rows(`member:approved:${c.id}:${m.id}`)).toHaveLength(1);
    await expect(approveMember(admin.id, c.id, m.id)).rejects.toThrow();
    expect(await rows(`member:approved:${c.id}:${m.id}`)).toHaveLength(1);
  });
  it('survives a notify failure', async () => {
    const c = await createCollege('m.edu.in');
    const admin = await addMember(c.id, 'COLLEGE_ADMIN');
    const m = await addPending(c.id);
    await whenNotifyThrows(`member:approved:${c.id}:${m.id}`, () => approveMember(admin.id, c.id, m.id));
    expect((await prisma.collegeMember.findUniqueOrThrow({ where: { userId: m.id } })).status).toBe('ACTIVE');
  });
});

describe('teacher application decided', () => {
  const applied = async () => {
    const c = await createCollege('t.edu.in');
    const admin = await addMember(c.id, 'COLLEGE_ADMIN');
    const user = await addMember(c.id);
    const app = await applyToTeach(user.id, { collegeId: c.id, note: 'I teach' });
    return { admin, user, app };
  };
  it('tells the applicant once', async () => {
    const { admin, user, app } = await applied();
    await decideApplication(admin.id, app.id, 'REJECTED');
    const got = await rows(`teacher:decided:${app.id}`);
    expect(got).toHaveLength(1);
    expect(got[0].userId).toBe(user.id);
  });
  it('survives a notify failure', async () => {
    const { admin, app } = await applied();
    await whenNotifyThrows(`teacher:decided:${app.id}`, () => decideApplication(admin.id, app.id, 'APPROVED'));
    expect((await prisma.teacherApplication.findUniqueOrThrow({ where: { id: app.id } })).status).toBe('APPROVED');
  });
});

describe('challenge judging closed', () => {
  const judged = async () => {
    const c = await createCollege('j.edu.in');
    const admin = await addMember(c.id, 'COLLEGE_ADMIN');
    const ch = await createChallenge(c.id, 'judging');
    const [a, b] = [await addMember(c.id), await addMember(c.id)];
    await prisma.challengeSubmission.createMany({
      data: [
        { challengeId: ch.id, userId: a.id, status: 'ACCEPTED', winner: true, repoUrl: 'https://github.com/a/b' },
        { challengeId: ch.id, userId: b.id, status: 'REJECTED', repoUrl: 'https://github.com/a/c' },
      ],
    });
    return { admin, ch, a, b };
  };
  it('gives every entrant their result', async () => {
    const { admin, ch, a, b } = await judged();
    await closeJudging(admin.id, ch.slug);
    const got = await rows(`challenge:result:${ch.id}`);
    expect(got).toHaveLength(2);
    expect(got.find((n) => n.userId === a.id)).toMatchObject({ kind: 'ACHIEVEMENT', link: `/flare/challenges/${ch.slug}` });
    expect(got.find((n) => n.userId === a.id)?.title).toContain('won');
    expect(got.find((n) => n.userId === b.id)).toMatchObject({ kind: 'SYSTEM' });
  });
  it('survives a notify failure', async () => {
    const { admin, ch } = await judged();
    await whenNotifyThrows(`challenge:result:${ch.id}`, () => closeJudging(admin.id, ch.slug));
    expect((await prisma.challenge.findUniqueOrThrow({ where: { id: ch.id } })).judgedAt).not.toBeNull();
  });
});

describe('doubts', () => {
  const doubt = async () => {
    const c = await createCollege('d.edu.in');
    const asker = await addMember(c.id);
    const teacher = await addMember(c.id, 'TEACHER');
    const d = await prisma.doubt.create({ data: { collegeId: c.id, askerId: asker.id, title: 'Closures', body: 'How do closures work?' } });
    return { asker, teacher, d };
  };
  it('answered: tells the asker once', async () => {
    const { asker, teacher, d } = await doubt();
    const { id } = await answer(teacher, d.id, 'A backpack.');
    const got = await rows(`doubt:answered:${id}`);
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ userId: asker.id, link: `/huddle/doubts/${d.id}` });
  });
  it('answered: survives a notify failure', async () => {
    const { teacher, d } = await doubt();
    await whenNotifyThrows(`doubt:answered:x`, () => answer(teacher, d.id, 'A backpack.'));
    expect(await prisma.doubtAnswer.count()).toBe(1);
  });
  it('helpful: tells the teacher once, mentioning the points', async () => {
    const { asker, teacher, d } = await doubt();
    const { id } = await answer(teacher, d.id, 'A backpack.');
    await markHelpful(asker.id, id);
    const got = await rows(`doubt:helpful:${d.id}`);
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ userId: teacher.id, kind: 'ACHIEVEMENT' });
    expect(got[0].body).toContain('5 mentor points');
  });
  it('helpful: survives a notify failure', async () => {
    const { asker, teacher, d } = await doubt();
    const { id } = await answer(teacher, d.id, 'A backpack.');
    await whenNotifyThrows(`doubt:helpful:${d.id}`, () => markHelpful(asker.id, id));
    expect((await prisma.userProfile.findUniqueOrThrow({ where: { userId: teacher.id } })).mentorPoints).toBe(5);
  });
});
