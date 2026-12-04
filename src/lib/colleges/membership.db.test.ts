import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { createUser } from '@/test/db/helpers';
import { addMember, addPending, createCollege, memberOf } from '@/test/db/college-members';
import { leaveCollege, myCollege, requestJoin, verifyCollegeOnSignIn, verifyFromGoogle } from './membership';

const google = { provider: 'google' };

describe('verifyFromGoogle and the sign-in event', () => {
  it('verifies a Google-verified email on an approved domain, subdomains included', async () => {
    const college = await createCollege('iitb.ac.in');
    const user = await createUser();
    await verifyCollegeOnSignIn({ user, account: google, profile: { email: 'a@cse.iitb.ac.in', email_verified: true } });
    const m = await memberOf(user.id);
    expect(m).toMatchObject({ collegeId: college.id, status: 'ACTIVE', verifiedBy: 'GOOGLE_DOMAIN', role: 'STUDENT' });
  });

  it('ignores an unverified email, a credentials sign-in and a pending college', async () => {
    await createCollege('iitb.ac.in');
    await createCollege('pending.edu', 'PENDING');
    const user = await createUser();
    await verifyCollegeOnSignIn({ user, account: google, profile: { email: 'a@iitb.ac.in', email_verified: false } });
    await verifyCollegeOnSignIn({ user, account: { provider: 'credentials' }, profile: { email: 'a@iitb.ac.in', email_verified: true } });
    await verifyCollegeOnSignIn({ user, account: google, profile: { email: 'a@pending.edu', email_verified: true } });
    expect(await memberOf(user.id)).toBeNull();
  });

  it('never throws, even when the database refuses', async () => {
    await createCollege('iitb.ac.in');
    const message = { user: { id: 'no-such-user' }, account: google, profile: { email: 'a@iitb.ac.in', email_verified: true } };
    await expect(verifyCollegeOnSignIn(message)).resolves.toBeUndefined();
  });

  it('leaves an ACTIVE membership elsewhere alone and keeps the role', async () => {
    const other = await createCollege('other.edu');
    await createCollege('iitb.ac.in');
    const user = await addMember(other.id, 'TEACHER');
    await verifyFromGoogle(user.id, 'a@iitb.ac.in', true);
    expect(await memberOf(user.id)).toMatchObject({ collegeId: other.id, role: 'TEACHER', verifiedBy: 'PLATFORM_ADMIN' });
  });

  it('promotes a PENDING membership at the same college and replaces one elsewhere', async () => {
    const iitb = await createCollege('iitb.ac.in');
    const other = await createCollege('other.edu');
    const a = await addPending(iitb.id);
    const b = await addPending(other.id);
    await verifyFromGoogle(a.id, 'a@iitb.ac.in', true);
    await verifyFromGoogle(b.id, 'b@iitb.ac.in', true);
    expect(await memberOf(a.id)).toMatchObject({ collegeId: iitb.id, status: 'ACTIVE' });
    expect(await memberOf(b.id)).toMatchObject({ collegeId: iitb.id, status: 'ACTIVE' });
  });

  it('is idempotent, also when two sign-ins race', async () => {
    await createCollege('iitb.ac.in');
    const user = await createUser();
    await Promise.all([verifyFromGoogle(user.id, 'a@iitb.ac.in', true), verifyFromGoogle(user.id, 'a@iitb.ac.in', true)]);
    await verifyFromGoogle(user.id, 'a@iitb.ac.in', true);
    expect(await prisma.collegeMember.count({ where: { userId: user.id } })).toBe(1);
  });
});

describe('requestJoin and leaveCollege', () => {
  it('joins ACTIVE with a linked Google account on the domain, PENDING without', async () => {
    const college = await createCollege('test.local');
    const proven = await createUser();
    await prisma.account.create({
      data: { userId: proven.id, type: 'oidc', provider: 'google', providerAccountId: proven.id },
    });
    const unproven = await createUser();
    expect((await requestJoin(proven.id, college.id)).status).toBe('ACTIVE');
    expect((await requestJoin(unproven.id, college.id)).status).toBe('PENDING');
  });

  it('refuses a pending college and a second membership', async () => {
    const pending = await createCollege('p.edu', 'PENDING');
    const college = await createCollege('c.edu');
    const user = await createUser();
    await expect(requestJoin(user.id, pending.id)).rejects.toMatchObject({ status: 404 });
    await requestJoin(user.id, college.id);
    await expect(requestJoin(user.id, college.id)).rejects.toMatchObject({ status: 409 });
  });

  it('lets a member leave, but not the last college admin', async () => {
    const college = await createCollege('c.edu');
    const student = await addMember(college.id);
    const admin = await addMember(college.id, 'COLLEGE_ADMIN');
    await leaveCollege(student.id);
    expect(await memberOf(student.id)).toBeNull();
    await expect(leaveCollege(admin.id)).rejects.toMatchObject({ status: 403 });
    await addMember(college.id, 'COLLEGE_ADMIN');
    await leaveCollege(admin.id);
    expect(await memberOf(admin.id)).toBeNull();
  });

  it('myCollege shows the membership and the pending application', async () => {
    const college = await createCollege('c.edu');
    const user = await addMember(college.id);
    await prisma.teacherApplication.create({ data: { userId: user.id, collegeId: college.id, note: 'hi' } });
    const mine = await myCollege(user.id);
    expect(mine.member?.college.slug).toBe(college.slug);
    expect(mine.application?.note).toBe('hi');
  });
});

describe('leaving with a pending teacher application', () => {
  it('cancels the application at that college in the same step', async () => {
    const college = await createCollege('c.edu');
    const user = await addMember(college.id);
    const app = await prisma.teacherApplication.create({ data: { userId: user.id, collegeId: college.id, note: 'hi' } });
    await leaveCollege(user.id);
    expect(await prisma.teacherApplication.findUniqueOrThrow({ where: { id: app.id } })).toMatchObject({
      status: 'REJECTED',
      decidedById: null,
    });
  });

  it('leaves a no-college application alone', async () => {
    const college = await createCollege('c.edu');
    const user = await addMember(college.id);
    const app = await prisma.teacherApplication.create({ data: { userId: user.id, note: 'hi' } });
    await leaveCollege(user.id);
    expect((await prisma.teacherApplication.findUniqueOrThrow({ where: { id: app.id } })).status).toBe('PENDING');
  });
});
