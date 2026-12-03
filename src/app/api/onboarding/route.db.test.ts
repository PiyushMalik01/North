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

  it('stores no personality when it was skipped, and a later retake does not pay again', async () => {
    const user = await createUser();
    signInAs(user);

    await submit();
    let profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.onboardingCompleted).toBe(true);
    expect(profile.personalityType).toBeNull();
    expect(profile.personalitySummary).toBeNull();
    expect(profile.theoryVsHandsOn).toBe(50);
    expect(profile.xp).toBe(50);

    await POST(jsonRequest('/api/onboarding', { name: 'Asha', choices: { '2am': 'red' } }), NO_PARAMS);
    profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.personalityType).toBe('Builder');
    expect(profile.xp).toBe(50);

    // A skipped retake keeps the earlier read.
    await submit();
    profile = await prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });
    expect(profile.personalityType).toBe('Builder');
  });

  it('keeps what an earlier run stored when a retake answers less', async () => {
    const user = await createUser();
    signInAs(user);
    const read = () => prisma.userProfile.findUniqueOrThrow({ where: { userId: user.id } });

    await POST(
      jsonRequest('/api/onboarding', {
        name: 'Asha',
        loves: ['love-web'],
        choices: { '2am': 'red', future: 'blue' },
      }),
      NO_PARAMS
    );
    const first = await read();
    expect(first.personalityType).toBe('Builder');
    expect(first.interests.length).toBeGreaterThan(0);

    await POST(
      jsonRequest('/api/onboarding', { name: 'Asha', norAnswers: { level: 'beginner' } }),
      NO_PARAMS
    );
    const retake = await read();
    expect(retake.personalityType).toBe(first.personalityType);
    expect(retake.personalitySummary).toBe(first.personalitySummary);
    expect(retake.theoryVsHandsOn).toBe(first.theoryVsHandsOn);
    expect(retake.interests).toEqual(first.interests);
    expect(retake.goal).toBe(first.goal);

    // Answering a dilemma alone re-derives the personality and leaves the interests.
    await POST(jsonRequest('/api/onboarding', { name: 'Asha', choices: { '2am': 'blue' } }), NO_PARAMS);
    const dilemmaOnly = await read();
    expect(dilemmaOnly.personalityType).not.toBeNull();
    expect(dilemmaOnly.interests).toEqual(first.interests);
  });
});
