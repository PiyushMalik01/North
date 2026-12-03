import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { PATCH } from './route';
import { NO_PARAMS, createUser } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const patch = (body: unknown) =>
  PATCH(
    new Request('http://localhost/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    NO_PARAMS
  );

describe('profile personal details', () => {
  it('sets the fields, returns them, and clears them with null or an empty string', async () => {
    const user = await createUser();
    signInAs(user);

    const set = await patch({
      location: ' Pune ',
      gender: 'non_binary',
      pronouns: 'they/them',
      branch: 'Computer Science',
      weeklyHours: 12,
    });
    expect(set.status).toBe(200);
    expect(await set.json()).toMatchObject({
      location: 'Pune',
      gender: 'non_binary',
      pronouns: 'they/them',
      branch: 'Computer Science',
      weeklyHours: 12,
    });

    // A field left out of the request keeps its value.
    expect(await (await patch({ branch: 'Physics' })).json()).toMatchObject({
      location: 'Pune',
      branch: 'Physics',
      weeklyHours: 12,
    });

    const cleared = await patch({
      location: '',
      gender: null,
      pronouns: '  ',
      branch: null,
      weeklyHours: null,
    });
    expect(cleared.status).toBe(200);
    const row = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(row).toMatchObject({
      location: null,
      gender: null,
      pronouns: null,
      branch: null,
      weeklyHours: null,
    });
  });

  it('rejects a gender outside the list and weekly hours of 0 or 81', async () => {
    signInAs(await createUser());
    expect((await patch({ gender: 'robot' })).status).toBe(400);
    expect((await patch({ weeklyHours: 0 })).status).toBe(400);
    expect((await patch({ weeklyHours: 81 })).status).toBe(400);
  });

  it('requires a session', async () => {
    signOut();
    expect((await patch({ location: 'Pune' })).status).toBe(401);
  });
});
