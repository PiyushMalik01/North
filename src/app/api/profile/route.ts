import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/api/guard';
import { route, readJson } from '@/lib/api/errors';
import { enforce } from '@/lib/api/rate-limit';
import { loadProfile } from '@/lib/profile/service';
import { avatarSchema } from '@/lib/avatar/parts';

export const dynamic = 'force-dynamic';

/**
 * The signed-in user's own profile.
 *
 * `/profile` used to render "Student Name / student@college.edu / Current
 * Streak: 3 days" as literal JSX, with a note saying editing would arrive
 * "once authentication is connected" - which it already was.
 */
/** An empty string from a form clears the field. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null)
    .nullable()
    .optional();

const patchSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    bio: z.string().trim().max(500).nullable().optional(),
    college: z.string().trim().max(120).nullable().optional(),
    year: z.number().int().min(1).max(8).nullable().optional(),
    goal: z.string().trim().max(200).nullable().optional(),
    leaderboardOptIn: z.boolean().optional(),
    calmMode: z.boolean().optional(),
    location: optionalText(120),
    gender: z
      .enum(['woman', 'man', 'non_binary', 'self_described', 'prefer_not_to_say'])
      .nullable()
      .optional(),
    pronouns: optionalText(40),
    branch: optionalText(120),
    weeklyHours: z.number().int().min(1).max(80).nullable().optional(),
    avatar: avatarSchema.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await loadProfile(user.id));
});

export const PATCH = route(async (req: Request) => {
  const user = await requireUser();
  await enforce(`profile:${user.id}`, 20, 60_000);

  const patch = patchSchema.parse(await readJson(req));

  await prisma.$transaction(async (tx) => {
    const userFields = {
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.bio !== undefined ? { bio: patch.bio } : {}),
      ...(patch.college !== undefined ? { college: patch.college } : {}),
      ...(patch.year !== undefined ? { year: patch.year } : {}),
    };
    if (Object.keys(userFields).length > 0) {
      await tx.user.update({ where: { id: user.id }, data: userFields });
    }
    const profileFields = {
      ...(patch.goal !== undefined ? { goal: patch.goal } : {}),
      ...(patch.leaderboardOptIn !== undefined
        ? { leaderboardOptIn: patch.leaderboardOptIn }
        : {}),
      ...(patch.calmMode !== undefined ? { calmMode: patch.calmMode } : {}),
      ...(patch.location !== undefined ? { location: patch.location } : {}),
      ...(patch.gender !== undefined ? { gender: patch.gender } : {}),
      ...(patch.pronouns !== undefined ? { pronouns: patch.pronouns } : {}),
      ...(patch.branch !== undefined ? { branch: patch.branch } : {}),
      ...(patch.weeklyHours !== undefined ? { weeklyHours: patch.weeklyHours } : {}),
      ...(patch.avatar !== undefined ? { avatar: patch.avatar ?? Prisma.DbNull } : {}),
    };
    if (Object.keys(profileFields).length > 0) {
      await tx.userProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, ...profileFields },
        update: profileFields,
      });
    }
  });

  return NextResponse.json(await loadProfile(user.id));
});
