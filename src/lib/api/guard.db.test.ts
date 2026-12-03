import { describe, expect, it } from 'vitest';
import { currentUser, requireAdmin, requireUser } from './guard';
import { HttpError } from './errors';
import { createUser } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

async function statusOf(run: () => Promise<unknown>): Promise<number | null> {
  try {
    await run();
    return null;
  } catch (err) {
    if (err instanceof HttpError) return err.status;
    throw err;
  }
}

describe('guards', () => {
  it('has no fallback identity: no session means no user', async () => {
    expect(await currentUser()).toBeNull();
    expect(await statusOf(requireUser)).toBe(401);
    expect(await statusOf(requireAdmin)).toBe(401);
  });

  it('lets a student through requireUser and stops them at requireAdmin', async () => {
    const student = await createUser('STUDENT');
    signInAs(student);
    expect((await requireUser()).id).toBe(student.id);
    expect(await statusOf(requireAdmin)).toBe(403);
  });

  it('lets an admin through requireAdmin', async () => {
    const admin = await createUser('ADMIN');
    signInAs(admin);
    expect((await requireAdmin()).role).toBe('ADMIN');
  });

  it('treats an unrecognised role as a student', async () => {
    const user = await createUser('STUDENT');
    signInAs({ ...user, role: 'SUPERUSER' as never });
    expect((await requireUser()).role).toBe('STUDENT');
    expect(await statusOf(requireAdmin)).toBe(403);
  });
});
