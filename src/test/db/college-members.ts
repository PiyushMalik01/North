import type { CollegeRole, CollegeStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createUser } from '@/test/db/helpers';

let n = 0;

/** A college with one email domain, approved unless told otherwise. */
export async function createCollege(domain: string, status: CollegeStatus = 'APPROVED') {
  n += 1;
  return prisma.college.create({
    data: { slug: `college-${n}-${Date.now()}`, name: `College ${n}`, status, domains: { create: { domain } } },
  });
}

/** An ACTIVE member with the given role (verified by a platform admin). */
export async function addMember(collegeId: string, role: CollegeRole = 'STUDENT', userId?: string) {
  const id = userId ?? (await createUser()).id;
  await prisma.collegeMember.create({
    data: { userId: id, collegeId, role, status: 'ACTIVE', verifiedBy: 'PLATFORM_ADMIN', verifiedAt: new Date() },
  });
  return prisma.user.findUniqueOrThrow({ where: { id } });
}

export async function addPending(collegeId: string) {
  const user = await createUser();
  await prisma.collegeMember.create({ data: { userId: user.id, collegeId } });
  return user;
}

export const memberOf = (userId: string) => prisma.collegeMember.findUnique({ where: { userId } });
