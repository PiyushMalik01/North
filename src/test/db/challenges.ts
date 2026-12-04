import type { SubmissionStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';

let n = 0;
const HOUR = 3_600_000;

/** A challenge in the given phase; `collegeId` null means a platform challenge. */
export async function createChallenge(
  collegeId: string | null,
  phase: 'upcoming' | 'open' | 'judging' | 'closed' = 'open'
) {
  n += 1;
  const now = Date.now();
  const w = {
    upcoming: [now + HOUR, now + 2 * HOUR],
    open: [now - HOUR, now + HOUR],
    judging: [now - 2 * HOUR, now - HOUR],
    closed: [now - 2 * HOUR, now - HOUR],
  }[phase];
  return prisma.challenge.create({
    data: {
      slug: `ch-${n}-${now}`, title: `Challenge ${n}`, brief: 'Build it', collegeId,
      opensAt: new Date(w[0]), closesAt: new Date(w[1]), judgedAt: phase === 'closed' ? new Date(now - HOUR / 2) : null,
    },
  });
}

export const createSubmission = (challengeId: string, userId: string, status: SubmissionStatus = 'SUBMITTED') =>
  prisma.challengeSubmission.create({ data: { challengeId, userId, repoUrl: 'https://github.com/a/b', status } });

/** Move a challenge's window, e.g. to close it after submissions were made. */
export const moveWindow = (id: string, opensAt: Date, closesAt: Date) =>
  prisma.challenge.update({ where: { id }, data: { opensAt, closesAt } });
