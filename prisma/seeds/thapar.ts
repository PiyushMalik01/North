import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PlacementKind, Prisma, PrismaClient } from '@prisma/client';
import { log } from './context';

/**
 * Thapar Institute of Engineering and Technology, Patiala, as a real college on
 * North, with its 2025-26 campus placement records.
 *
 * Placement data is the aggregate public record from the placement dashboard
 * (companies, roles, packages, offers per branch). It names no student.
 * Re-running replaces the season with the file's contents, so a fresher export
 * can be dropped in and re-seeded.
 */
export const THAPAR = {
  slug: 'thapar',
  name: 'Thapar Institute of Engineering and Technology',
  city: 'Patiala',
  domains: ['thapar.edu'],
};

interface Role {
  role: string;
  kind: PlacementKind;
  kindLabel: string;
  date?: string;
  ctcLPA?: number;
  ctcLabel?: string;
  stipend?: number;
  stipendLabel?: string;
  branches?: string[];
  cgpa?: number;
  selected?: number;
  byBranch?: Record<string, number>;
  location?: string;
}
interface File {
  session: string;
  source: string;
  sourceUpdated: string;
  summary: Prisma.InputJsonValue;
  branches: { branch: string; offers: number; batchStrength?: number | null }[];
  companies: { name: string; roles: Role[] }[];
}

export async function seedThapar(prisma: PrismaClient, demo = false): Promise<string> {
  const college = await prisma.college.upsert({
    where: { slug: THAPAR.slug },
    update: {},
    create: { slug: THAPAR.slug, name: THAPAR.name, city: THAPAR.city, status: 'APPROVED', decidedAt: new Date() },
    select: { id: true },
  });
  for (const domain of THAPAR.domains) {
    const taken = await prisma.collegeDomain.findUnique({ where: { domain } });
    if (!taken) await prisma.collegeDomain.create({ data: { domain, collegeId: college.id } });
  }

  const data = JSON.parse(readFileSync(join(__dirname, 'data', 'thapar-placements.json'), 'utf8')) as File;
  await prisma.$transaction(
    async (tx) => {
      await tx.placementSeason.deleteMany({ where: { collegeId: college.id, session: data.session } });
      const season = await tx.placementSeason.create({
        data: {
          collegeId: college.id,
          session: data.session,
          source: data.source,
          sourceUpdatedAt: new Date(`${data.sourceUpdated}T00:00:00.000Z`),
          summary: data.summary,
          branches: { create: data.branches.map((b) => ({ branch: b.branch, offers: b.offers, batchStrength: b.batchStrength ?? null })) },
        },
        select: { id: true },
      });
      for (const c of data.companies) {
        await tx.placementCompany.create({
          data: {
            seasonId: season.id,
            name: c.name,
            offers: {
              create: c.roles.map((r) => ({
                role: r.role,
                kind: r.kind,
                kindLabel: r.kindLabel,
                noticeDate: r.date ? new Date(`${r.date}T00:00:00.000Z`) : null,
                ctcLPA: r.ctcLPA ?? null,
                ctcLabel: r.ctcLabel ?? null,
                stipendPerMonth: r.stipend ?? null,
                stipendLabel: r.stipendLabel ?? null,
                eligibleBranches: r.branches ?? [],
                cgpaCutoff: r.cgpa ?? null,
                selected: r.selected ?? null,
                selectedByBranch: r.byBranch ?? undefined,
                location: r.location ?? null,
              })),
            },
          },
        });
      }
    },
    { timeout: 120_000 }
  );
  if (demo) {
    // Demo students join Thapar as verified members, so the cohort half of the
    // placement dashboard has someone in it. Never touches a real account.
    const demoUsers = await prisma.user.findMany({ where: { email: { endsWith: '@north.dev' }, role: 'STUDENT' }, select: { id: true } });
    for (const u of demoUsers) {
      const has = await prisma.collegeMember.findUnique({ where: { userId: u.id } });
      if (!has) {
        await prisma.collegeMember.create({
          data: { userId: u.id, collegeId: college.id, role: 'STUDENT', status: 'ACTIVE', verifiedBy: 'PLATFORM_ADMIN', verifiedAt: new Date() },
        });
      }
    }
  }
  log(`Thapar: ${data.companies.length} companies, ${data.companies.reduce((n, c) => n + c.roles.length, 0)} roles (${data.session})`);
  return college.id;
}
