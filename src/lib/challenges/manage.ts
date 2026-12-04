import { badRequest, conflict, forbidden } from '@/lib/api/errors';
import { prisma } from '@/lib/prisma';
import { isPoster, loadViewer, lockedVisible, type Db } from './access';
import type { ChallengeInput, ChallengePatch } from './schemas';

function slugify(title: string): string {
  const s = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  return s || 'challenge';
}

function checkDates(opensAt: Date, closesAt: Date, now: Date) {
  if (closesAt <= opensAt) throw badRequest('It must close after it opens');
  if (closesAt <= now) throw badRequest('It must close in the future');
}

export async function postChallenge(userId: string, input: ChallengeInput) {
  return prisma.$transaction(async (tx) => {
    const viewer = await loadViewer(userId, tx);
    let collegeId: string | null = null;
    // Before any lookup, so a non-poster gets the same 403 whether the slug exists or not.
    const mayPostForACollege = viewer.member?.status === 'ACTIVE' && viewer.member.role === 'COLLEGE_ADMIN';
    if (!viewer.isAdmin && !(input.collegeSlug && mayPostForACollege)) throw forbidden('Only admins can post a challenge');
    if (input.collegeSlug) {
      const college = await tx.college.findUnique({ where: { slug: input.collegeSlug } });
      if (!college || college.status !== 'APPROVED') throw badRequest('Unknown college');
      collegeId = college.id;
    }
    if (!isPoster(viewer, { collegeId })) throw forbidden('Only admins can post a challenge');
    const now = new Date();
    const opensAt = input.opensAt ?? now;
    checkDates(opensAt, input.closesAt, now);

    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('challenges:create'))`;
    const base = slugify(input.title);
    let slug = base;
    for (let n = 2; await tx.challenge.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`;
    return tx.challenge.create({
      data: {
        slug, title: input.title, brief: input.brief, sponsor: input.sponsor ?? null, prize: input.prize ?? null,
        collegeId, postedById: userId, opensAt, closesAt: input.closesAt,
      },
      select: { slug: true, title: true, opensAt: true, closesAt: true },
    });
  });
}

/** A visible challenge the viewer may change (404 if invisible, 403 if not the poster), locked. */
export async function posterTarget(tx: Db, userId: string, slug: string) {
  const viewer = await loadViewer(userId, tx);
  const c = await lockedVisible(tx, viewer, slug);
  if (!isPoster(viewer, c)) throw forbidden('Only the poster can do that');
  return c;
}

export async function updateChallenge(userId: string, slug: string, patch: ChallengePatch) {
  return prisma.$transaction(async (tx) => {
    const c = await posterTarget(tx, userId, slug);
    const now = new Date();
    if (c.judgedAt || now >= c.closesAt) throw conflict('This challenge is closed');
    const opened = now >= c.opensAt;
    if (opened && patch.opensAt && patch.opensAt.getTime() !== c.opensAt.getTime()) {
      throw conflict('It has already opened');
    }
    checkDates(opened ? c.opensAt : (patch.opensAt ?? c.opensAt), patch.closesAt ?? c.closesAt, now);
    return tx.challenge.update({
      where: { id: c.id },
      data: { ...patch, opensAt: opened ? undefined : patch.opensAt },
      select: { slug: true, title: true, opensAt: true, closesAt: true },
    });
  });
}

export async function deleteChallenge(userId: string, slug: string) {
  await prisma.$transaction(async (tx) => {
    const c = await posterTarget(tx, userId, slug);
    // Submissions lock the same key, so none can arrive between this count and the delete.
    if ((await tx.challengeSubmission.count({ where: { challengeId: c.id } })) > 0) {
      throw conflict('It has submissions and cannot be deleted');
    }
    await tx.challenge.delete({ where: { id: c.id } });
  });
}
