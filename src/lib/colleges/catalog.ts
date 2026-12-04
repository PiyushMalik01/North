import { notifySafe } from '@/lib/notifications/safe';
import type { CollegeStatus, Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';
import { badRequest, conflict, notFound } from '@/lib/api/errors';
import { domainCandidates, normalizeDomain } from '@/lib/colleges/domains';
import type { CollegeInput } from '@/lib/colleges/schemas';

const PAGE = 50;

/** Mail providers and public suffixes no college owns; admin approval is the real gate. */
export const BLOCKED_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'yahoo.com',
  'yahoo.co.in', 'icloud.com', 'proton.me', 'protonmail.com', 'rediffmail.com',
  'ac.in', 'edu.in', 'edu', 'co.in', 'org.in', 'gov.in', 'nic.in',
  'ac.uk', 'co.uk', 'org.uk', 'edu.au', 'com.au', 'ac.nz', 'edu.pk', 'edu.sg', 'ac.jp', 'ac.kr',
  'edu.cn', 'ac.za', 'com.br', 'edu.br',
  'aol.com', 'gmx.com', 'mail.com', 'zoho.com', 'yandex.com', 'qq.com', '163.com',
]);

export function slugify(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  return slug || 'college';
}

/** Normalize one domain, or a 400 when it is malformed, a public provider or a bare suffix. */
export function vetDomain(input: string): string {
  const d = normalizeDomain(input);
  if (!d || d.split('.').length < 2) throw badRequest(`"${input.slice(0, 80)}" is not a valid domain`);
  if (BLOCKED_DOMAINS.has(d)) throw badRequest(`${d} is a public domain and cannot belong to a college`);
  return d;
}

function vetDomains(inputs: string[]): string[] {
  const list = [...new Set(inputs.map(vetDomain))];
  if (list.some((a) => list.some((b) => a !== b && a.endsWith(`.${b}`)))) {
    throw badRequest('List each domain once; one of them contains another');
  }
  return list;
}

/** 409 when any domain equals, contains or sits inside a domain some college already holds (any status). */
async function assertFree(tx: Prisma.TransactionClient, domains: string[]) {
  const parents = domains.flatMap((d) => domainCandidates(`x@${d}`));
  const children = domains.map((d) => `%.${d}`);
  const hit = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "CollegeDomain" WHERE domain = ANY(${parents}) OR domain LIKE ANY(${children}) LIMIT 1`;
  if (hit.length > 0) throw conflict('That domain is already taken');
}

const isUniqueViolation = (e: unknown) => (e as { code?: unknown })?.code === 'P2002';

/** Run a write; a unique-constraint race becomes a 409. */
async function guarded<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (isUniqueViolation(e)) throw conflict('That domain is already taken');
    throw e;
  }
}

async function insertCollege(
  tx: Prisma.TransactionClient,
  input: CollegeInput,
  data: Pick<Prisma.CollegeUncheckedCreateInput, 'status' | 'requestedById' | 'decidedById' | 'decidedAt'>
) {
  const domains = vetDomains(input.domains);
  // One lock for every creation: the slug and domain checks below cannot interleave.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('college:create'))`;
  await assertFree(tx, domains);

  const base = slugify(input.name);
  let slug = base;
  for (let n = 2; await tx.college.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`;

  return tx.college.create({
    data: { ...data, slug, name: input.name, city: input.city ?? null, domains: { create: domains.map((domain) => ({ domain })) } },
    select: { id: true, slug: true, name: true, city: true, status: true, domains: { select: { domain: true } } },
  });
}

export function requestCollege(userId: string, input: CollegeInput) {
  return guarded(() =>
    prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'college:request:' + userId}))`;
      const pending = await tx.college.count({ where: { requestedById: userId, status: 'PENDING' } });
      if (pending > 0) throw conflict('You already have a college request waiting for review');
      return insertCollege(tx, input, { status: 'PENDING', requestedById: userId });
    })
  );
}

export function createCollege(adminId: string, input: CollegeInput) {
  return guarded(() =>
    prisma.$transaction((tx) =>
      insertCollege(tx, input, { status: 'APPROVED', requestedById: adminId, decidedById: adminId, decidedAt: new Date() })
    )
  );
}

export async function decideCollege(adminId: string, collegeId: string, status: 'APPROVED' | 'REJECTED') {
  const { requestedById, ...college } = await prisma.$transaction(async (tx) => {
    // Only PENDING moves; the conditional update makes two racing decisions safe.
    const res = await tx.college.updateMany({
      where: { id: collegeId, status: 'PENDING' },
      data: { status, decidedById: adminId, decidedAt: new Date() },
    });
    if (res.count === 0) {
      const exists = await tx.college.findUnique({ where: { id: collegeId }, select: { id: true } });
      throw exists ? conflict('This request was already decided') : notFound('College not found');
    }
    if (status === 'REJECTED') await tx.collegeDomain.deleteMany({ where: { collegeId } });
    return tx.college.findUniqueOrThrow({
      where: { id: collegeId },
      select: { id: true, slug: true, name: true, status: true, requestedById: true, domains: { select: { domain: true } } },
    });
  });
  if (requestedById) {
    const ok = status === 'APPROVED';
    await notifySafe(requestedById, {
      kind: 'SYSTEM',
      title: ok ? `${college.name} is on North` : `${college.name} was not approved`,
      body: ok ? 'Your college request was approved. You can now join it with your college email.' : 'Your college request was not approved.',
      link: '/huddle/college',
      key: `college:decided:${collegeId}`,
    });
  }
  return college;
}

export function addDomain(collegeId: string, input: string) {
  const domain = vetDomain(input);
  return guarded(() =>
    prisma.$transaction(async (tx) => {
      // Same lock order as creation: global first, then this college.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('college:create'))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'college:domains:' + collegeId}))`;
      const college = await tx.college.findUnique({ where: { id: collegeId }, select: { status: true } });
      if (!college) throw notFound('College not found');
      if (college.status === 'REJECTED') throw conflict('This college was rejected');
      await assertFree(tx, [domain]);
      if ((await tx.collegeDomain.count({ where: { collegeId } })) >= 5) {
        throw badRequest('A college can have at most 5 domains');
      }
      await tx.collegeDomain.create({ data: { collegeId, domain } });
      return { domain };
    })
  );
}

export async function removeDomain(collegeId: string, input: string) {
  const domain = normalizeDomain(input);
  if (!domain) throw badRequest('Not a valid domain');
  const res = await prisma.collegeDomain.deleteMany({ where: { collegeId, domain } });
  if (res.count === 0) throw notFound('Domain not found on this college');
  return { domain };
}

export async function listApproved(q?: string, cursor?: string | null) {
  const rows = await prisma.college.findMany({
    where: { status: 'APPROVED', ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}) },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    take: PAGE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true, slug: true, name: true, city: true,
      domains: { select: { domain: true }, orderBy: { domain: 'asc' } },
      _count: { select: { members: { where: { status: 'ACTIVE' } } } },
    },
  });
  const page = rows.slice(0, PAGE);
  return {
    items: page.map(({ _count, domains, ...c }) => ({ ...c, domains: domains.map((d) => d.domain), memberCount: _count.members })),
    nextCursor: rows.length > PAGE ? page[page.length - 1].id : null,
  };
}

export async function listForAdmin(status?: CollegeStatus, cursor?: string | null) {
  const rows = await prisma.college.findMany({
    where: status ? { status } : {},
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true, slug: true, name: true, city: true, status: true, createdAt: true, decidedAt: true,
      domains: { select: { domain: true }, orderBy: { domain: 'asc' } },
      requestedBy: { select: { id: true, name: true, email: true } },
    },
  });
  const page = rows.slice(0, PAGE);
  return {
    items: page.map(({ domains, ...c }) => ({ ...c, domains: domains.map((d) => d.domain) })),
    nextCursor: rows.length > PAGE ? page[page.length - 1].id : null,
  };
}
