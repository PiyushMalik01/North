import { NextResponse } from 'next/server';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { computeProfile } from '@/lib/onboarding/profile';
import { deriveProfile } from '@/lib/onboarding/derive';
import { applyActivity, ensureProfile, lockUser, readProgress } from '@/lib/progress/service';

export const dynamic = 'force-dynamic';

/**
 * Persist the result of onboarding.
 *
 * The raw answers are sent; the *profile* is computed on the server with the
 * same pure function the UI uses for its read-back. Nothing about the derived
 * profile is client-supplied, so it cannot be forged and it cannot drift from
 * what the questions actually mean.
 */
const YEARS = ['1st', '2nd', '3rd', '4th', 'grad'] as const;

const onboardingSchema = z.object({
  name: z.string().trim().max(80).default(''),
  college: z.string().trim().max(120).default(''),
  year: z.enum(YEARS).optional(),
  loves: z.array(z.string().max(64)).max(50).default([]),
  choices: z.record(z.string().max(64), z.enum(['blue', 'red'])).default({}),
  norAnswers: z
    .object({
      interestFocus: z.string().trim().max(200).optional(),
      level: z.string().trim().max(200).optional(),
      timeline: z.string().trim().max(200).optional(),
    })
    .default({}),
});

const YEAR_TO_INT: Record<(typeof YEARS)[number], number> = {
  '1st': 1,
  '2nd': 2,
  '3rd': 3,
  '4th': 4,
  grad: 5,
};

export const POST = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`onboarding:${user.id}`, 10, 60_000);

  const answers = onboardingSchema.parse(await readJson(req));

  const inferred = computeProfile({
    name: answers.name,
    college: answers.college,
    year: answers.year ?? '1st',
    loves: answers.loves,
    choices: answers.choices,
    norAnswers: answers.norAnswers,
  });
  const derived = deriveProfile(inferred, answers.name, answers.norAnswers);

  await prisma.$transaction(async (tx) => {
    // Decide "first completion" under the per-user lock so two submits cannot both pay.
    await ensureProfile(tx, user.id);
    await lockUser(tx, user.id);
    const { onboardingCompleted } = await tx.userProfile.findUniqueOrThrow({
      where: { userId: user.id },
      select: { onboardingCompleted: true },
    });

    // Keep the display name and college on the user record, which is what the
    // rest of the app reads.
    await tx.user.update({
      where: { id: user.id },
      data: {
        ...(answers.name ? { name: answers.name } : {}),
        ...(answers.college ? { college: answers.college } : {}),
        ...(answers.year ? { year: YEAR_TO_INT[answers.year] } : {}),
      },
    });

    // Interests and goal have their own guards; spreading them with the personality would undo those.
    const { interests, goal, ...personality } = derived;
    await tx.userProfile.update({
      where: { userId: user.id },
      // Write each part only if it was answered, so a retake from an empty
      // browser or with skipped steps cannot wipe what an earlier run stored.
      data: {
        ...(interests.length ? { interests } : {}),
        ...(goal ? { goal } : {}),
        ...(personality.personalityType ? personality : {}),
        onboardingCompleted: true,
      },
    });

    // Re-running onboarding must not award the bonus twice.
    if (!onboardingCompleted) {
      await applyActivity(tx, user.id, {
        action: 'onboarding.completed',
        xp: 50,
        details: derived.personalityType ? { personalityType: derived.personalityType } : {},
      });
    }
  });

  return NextResponse.json({ ok: true, ...(await readProgress(user.id)) });
});
