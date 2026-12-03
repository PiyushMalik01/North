/** Admin validation and writes for the careers dataset. Server only. */
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { HttpError } from '@/lib/api/errors';

const slug = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lower case words joined by dashes');
const httpUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || /^https?:\/\/[^\s]+$/.test(v), 'Use an http or https address')
  .transform((v) => v || null);

export const roleSchema = z
  .object({
    slug,
    title: z.string().trim().min(2).max(80),
    summary: z.string().trim().min(1).max(400),
    demand: z.number().int().min(0).max(100),
    trend: z.enum(['UP', 'FLAT', 'DOWN']),
    salaryMinLpa: z.number().int().min(0).max(200).nullable(),
    salaryMaxLpa: z.number().int().min(0).max(200).nullable(),
    source: z.string().trim().min(3).max(300),
    sourceUrl: httpUrl.nullable().optional(),
    asOf: z.iso.date(),
    published: z.boolean(),
    sortOrder: z.number().int().min(0).max(1000).default(0),
    skills: z
      .array(
        z
          .object({ nodeId: z.string().min(1).max(64), weight: z.number().int().min(1).max(3) })
          .strict()
      )
      .max(40)
      .refine((s) => new Set(s.map((x) => x.nodeId)).size === s.length, 'A skill is listed twice'),
  })
  .strict()
  .refine(
    (r) => r.salaryMinLpa === null || r.salaryMaxLpa === null || r.salaryMinLpa <= r.salaryMaxLpa,
    'The pay band minimum is above its maximum'
  );

export const firmSchema = z
  .object({
    slug,
    name: z.string().trim().min(1).max(80),
    blurb: z.string().trim().min(1).max(300),
    sector: z.string().trim().min(1).max(60),
    url: httpUrl.nullable().optional(),
    stack: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    published: z.boolean(),
    sortOrder: z.number().int().min(0).max(1000).default(0),
    roleIds: z.array(z.string().min(1).max(64)).max(40),
  })
  .strict();

export type RoleInput = z.infer<typeof roleSchema>;
export type FirmInput = z.infer<typeof firmSchema>;

async function assertNodes(ids: string[]) {
  const found = await prisma.skillNode.count({ where: { id: { in: ids }, retiredAt: null } });
  if (found !== ids.length) throw new HttpError(400, 'Unknown skill in the list');
}

async function assertRoles(ids: string[]) {
  const found = await prisma.marketRole.count({ where: { id: { in: ids } } });
  if (found !== new Set(ids).size) throw new HttpError(400, 'Unknown role in the list');
}

function roleData(r: RoleInput) {
  return {
    slug: r.slug,
    title: r.title,
    summary: r.summary,
    demand: r.demand,
    trend: r.trend,
    salaryMinLpa: r.salaryMinLpa,
    salaryMaxLpa: r.salaryMaxLpa,
    source: r.source,
    sourceUrl: r.sourceUrl ?? null,
    asOf: new Date(`${r.asOf}T00:00:00.000Z`),
    published: r.published,
    sortOrder: r.sortOrder,
  };
}

/** Create a role, or replace one whole (its skill list included). */
export async function saveRole(input: RoleInput, id?: string) {
  await assertNodes(input.skills.map((s) => s.nodeId));
  return prisma.$transaction(async (tx) => {
    const role = id
      ? await tx.marketRole.update({ where: { id }, data: roleData(input) })
      : await tx.marketRole.create({ data: roleData(input) });
    await tx.marketRoleSkill.deleteMany({ where: { roleId: role.id } });
    if (input.skills.length > 0) {
      await tx.marketRoleSkill.createMany({
        data: input.skills.map((s) => ({ roleId: role.id, ...s })),
      });
    }
    return role;
  });
}

export async function saveFirm(input: FirmInput, id?: string) {
  await assertRoles(input.roleIds);
  const { roleIds, ...rest } = input;
  const data = { ...rest, url: rest.url ?? null };
  return prisma.$transaction(async (tx) => {
    const firm = id
      ? await tx.firm.update({ where: { id }, data })
      : await tx.firm.create({ data });
    await tx.firmRole.deleteMany({ where: { firmId: firm.id } });
    const unique = [...new Set(roleIds)];
    if (unique.length > 0)
      await tx.firmRole.createMany({ data: unique.map((roleId) => ({ firmId: firm.id, roleId })) });
    return firm;
  });
}

/** Everything the admin screen needs in one read, unpublished rows included. */
export async function readMarketAdmin() {
  const [roles, firms, nodes] = await Promise.all([
    prisma.marketRole.findMany({
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
      include: { skills: { select: { nodeId: true, weight: true } } },
    }),
    prisma.firm.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { roles: { select: { roleId: true } } },
    }),
    prisma.skillNode.findMany({
      where: { retiredAt: null },
      orderBy: [{ treeId: 'asc' }, { sortOrder: 'asc' }],
      select: { id: true, slug: true, name: true },
    }),
  ]);
  return {
    roles: roles.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      summary: r.summary,
      demand: r.demand,
      trend: r.trend,
      salaryMinLpa: r.salaryMinLpa,
      salaryMaxLpa: r.salaryMaxLpa,
      source: r.source,
      sourceUrl: r.sourceUrl,
      asOf: r.asOf.toISOString().slice(0, 10),
      published: r.published,
      sortOrder: r.sortOrder,
      skills: r.skills,
    })),
    firms: firms.map((f) => ({
      id: f.id,
      slug: f.slug,
      name: f.name,
      blurb: f.blurb,
      sector: f.sector,
      url: f.url,
      stack: f.stack,
      published: f.published,
      sortOrder: f.sortOrder,
      roleIds: f.roles.map((x) => x.roleId),
    })),
    nodes,
  };
}
