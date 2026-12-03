/**
 * Consent for Section 12 layer (c): the public handle and the two switches.
 * Recruiter visibility needs the public profile, and the public profile needs
 * a handle; the database CHECK backs up the first rule.
 */
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { badRequest, conflict } from '@/lib/api/errors';
import { ensureProfile } from '@/lib/progress/service';
import { normaliseUsername, usernameProblem } from './username';

export interface Sharing {
  username: string | null;
  publicProfile: boolean;
  recruiterVisible: boolean;
}

export const sharingSchema = z
  .object({
    username: z.string().max(40).nullable().optional(),
    publicProfile: z.boolean().optional(),
    recruiterVisible: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

export async function readSharing(userId: string): Promise<Sharing> {
  const p = await prisma.userProfile.findUnique({
    where: { userId },
    select: { username: true, publicProfile: true, recruiterVisible: true },
  });
  return p ?? { username: null, publicProfile: false, recruiterVisible: false };
}

export async function saveSharing(
  userId: string,
  input: z.infer<typeof sharingSchema>
): Promise<Sharing> {
  const current = await readSharing(userId);
  let username = current.username;
  if (input.username !== undefined) {
    username =
      input.username === null || input.username.trim() === ''
        ? null
        : normaliseUsername(input.username);
    if (username !== null) {
      const problem = usernameProblem(username);
      if (problem) throw badRequest(problem);
    }
  }
  const publicProfile = (input.publicProfile ?? current.publicProfile) && username !== null;
  if (input.publicProfile && username === null)
    throw badRequest('Pick a username before going public');
  if (input.recruiterVisible && !publicProfile) {
    throw badRequest('Turn the public profile on before showing it to recruiters');
  }
  // Going private, or dropping the handle, also leaves recruiter search.
  const recruiterVisible = (input.recruiterVisible ?? current.recruiterVisible) && publicProfile;

  try {
    return await prisma.$transaction(async (tx) => {
      await ensureProfile(tx, userId);
      return tx.userProfile.update({
        where: { userId },
        data: { username, publicProfile, recruiterVisible },
        select: { username: true, publicProfile: true, recruiterVisible: true },
      });
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw conflict('That username is taken');
    }
    throw err;
  }
}
