import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { addMember, addPending, createCollege, memberOf } from '@/test/db/college-members';
import { approveMember, removeMember } from './membership-admin';
import { lockCollege, verifyFromGoogle } from './membership';

describe('college admin actions under concurrency', () => {
  it('an admin removed while their approval waits for the college lock cannot approve', async () => {
    const college = await createCollege('c.edu');
    const admin = await addMember(college.id, 'COLLEGE_ADMIN');
    const pending = await addPending(college.id);
    let approval: Promise<unknown> = Promise.resolve();
    await prisma.$transaction(async (tx) => {
      await lockCollege(tx, college.id);
      approval = approveMember(admin.id, college.id, pending.id).catch((err: unknown) => err);
      // Give a check made outside the lock time to run and pass, so the test would catch it.
      await new Promise((r) => setTimeout(r, 300));
      await tx.collegeMember.delete({ where: { userId: admin.id } });
    });
    expect(await approval).toMatchObject({ status: 403 });
    expect((await memberOf(pending.id))?.status).toBe('PENDING');
  });

  it('a Google sign-in never relabels an admin approval', async () => {
    const college = await createCollege('c.edu');
    const admin = await addMember(college.id, 'COLLEGE_ADMIN');
    const pending = await addPending(college.id);
    await approveMember(admin.id, college.id, pending.id);
    await verifyFromGoogle(pending.id, 'p@c.edu', true);
    expect(await memberOf(pending.id)).toMatchObject({ verifiedBy: 'COLLEGE_ADMIN', verifiedById: admin.id });
  });

  it('an approval racing a Google sign-in leaves one consistent proof', async () => {
    const college = await createCollege('c.edu');
    const admin = await addMember(college.id, 'COLLEGE_ADMIN');
    const pending = await addPending(college.id);
    const [approved] = await Promise.allSettled([
      approveMember(admin.id, college.id, pending.id),
      verifyFromGoogle(pending.id, 'p@c.edu', true),
    ]);
    const m = await memberOf(pending.id);
    expect(m?.status).toBe('ACTIVE');
    if (m?.verifiedBy === 'COLLEGE_ADMIN') expect(m.verifiedById).toBe(admin.id);
    else expect([m?.verifiedById, approved.status]).toEqual([null, 'rejected']);
  });

  it('removing a member needs rights checked inside the lock too', async () => {
    const college = await createCollege('c.edu');
    const student = await addMember(college.id);
    await expect(removeMember(student.id, college.id, student.id)).rejects.toMatchObject({ status: 403 });
  });
});
