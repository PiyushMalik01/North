import { describe, expect, it } from 'vitest';
import { PATCH } from './route';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';
import { prisma } from '@/lib/prisma';

const patch = (body: unknown) => PATCH(jsonRequest('/api/admin/users', body), NO_PARAMS);

/** Signed in as an admin whose own row does not count as an active admin. */
async function signInAsOutsideAdmin() {
  const caller = await createUser();
  signInAs({ ...caller, role: 'ADMIN' });
}

describe('PATCH /api/admin/users', () => {
  it('refuses a student', async () => {
    const student = await createUser();
    signInAs(student);
    expect((await patch({ userId: student.id, role: 'ADMIN' })).status).toBe(403);
  });

  it('will not demote or suspend the last active admin', async () => {
    await signInAsOutsideAdmin();
    const last = await createUser('ADMIN');
    expect((await patch({ userId: last.id, role: 'STUDENT' })).status).toBe(403);
    expect((await patch({ userId: last.id, status: 'SUSPENDED' })).status).toBe(403);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: last.id } })).role).toBe('ADMIN');
  });

  it('allows demoting an admin who is already suspended', async () => {
    await signInAsOutsideAdmin();
    const target = await createUser('ADMIN');
    await prisma.user.update({ where: { id: target.id }, data: { status: 'SUSPENDED' } });
    expect((await patch({ userId: target.id, role: 'STUDENT' })).status).toBe(200);
  });

  it('allows demoting an admin while another stays active', async () => {
    await signInAsOutsideAdmin();
    const target = await createUser('ADMIN');
    await createUser('ADMIN');
    expect((await patch({ userId: target.id, role: 'STUDENT' })).status).toBe(200);
  });

  it('keeps an active admin when changes race', async () => {
    await signInAsOutsideAdmin();
    const only = await createUser('ADMIN');
    const other = await createUser();
    await Promise.allSettled([
      Promise.resolve(patch({ userId: other.id, role: 'ADMIN' })).then(() =>
        patch({ userId: other.id, status: 'SUSPENDED' })
      ),
      patch({ userId: only.id, role: 'STUDENT' }),
    ]);
    expect(await prisma.user.count({ where: { role: 'ADMIN', status: 'ACTIVE' } })).toBeGreaterThan(
      0
    );
  });
});
