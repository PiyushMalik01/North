import { describe, expect, it } from 'vitest';
import { requireCollegeRole } from './guard';
import { createUser } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { addMember, addPending, createCollege } from '@/test/db/college-members';

describe('requireCollegeRole', () => {
  it('401 signed out, 403 for the wrong role, college or a pending member', async () => {
    const college = await createCollege('c.edu');
    const other = await createCollege('o.edu');
    await expect(requireCollegeRole(college.id, ['STUDENT'])).rejects.toMatchObject({ status: 401 });
    signInAs(await addMember(college.id));
    await expect(requireCollegeRole(college.id, ['COLLEGE_ADMIN'])).rejects.toMatchObject({ status: 403 });
    await expect(requireCollegeRole(other.id, ['STUDENT'])).rejects.toMatchObject({ status: 403 });
    signInAs(await addPending(college.id));
    await expect(requireCollegeRole(college.id, ['STUDENT'])).rejects.toMatchObject({ status: 403 });
  });

  it('passes an ACTIVE member with the role, and a platform admin without one', async () => {
    const college = await createCollege('c.edu');
    const admin = await addMember(college.id, 'COLLEGE_ADMIN');
    signInAs(admin);
    expect((await requireCollegeRole(college.id, ['COLLEGE_ADMIN'])).member?.userId).toBe(admin.id);
    signInAs(await createUser('ADMIN'));
    expect((await requireCollegeRole(college.id, ['COLLEGE_ADMIN'])).member).toBeNull();
  });
});
