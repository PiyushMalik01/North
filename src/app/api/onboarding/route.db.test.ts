import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { POST } from './route';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const submit = () => POST(jsonRequest('/api/onboarding', { name: 'Asha' }), NO_PARAMS);

describe('onboarding', () => {
  it('pays the bonus once, even for submits that overlap', async () => {
    const user = await createUser();
    signInAs(user);

    const results = await Promise.all([submit(), submit()]);
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    await submit();

    const profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.xp).toBe(50);
    expect(await prisma.activityLog.count({ where: { userId: user.id } })).toBe(1);
  });
});
