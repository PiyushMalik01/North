/**
 * Seeds North's demo accounts, then the full learning catalog (providers,
 * topics, courses, modules, materials, skills, prerequisites, roadmaps) by
 * delegating to the shared catalog seeder - the catalog has exactly one
 * implementation, shared with `npm run db:seed:catalog`.
 *
 *   npm run db:seed:platform
 */
import 'dotenv/config';
import { PrismaClient, type Role } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { seedCatalog } from './catalog-seeder';

const pool = new pg.Pool({ connectionString: process.env.DIRECT_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = 'north1234';

const USERS: { email: string; name: string; role: Role }[] = [
  { email: 'admin@north.dev', name: 'North Admin', role: 'ADMIN' },
  { email: 'piyush@north.dev', name: 'Piyush', role: 'STUDENT' },
  { email: 'aanya@north.dev', name: 'Aanya', role: 'STUDENT' },
  { email: 'rohan@north.dev', name: 'Rohan', role: 'STUDENT' },
  { email: 'meera@north.dev', name: 'Meera', role: 'STUDENT' },
  { email: 'kabir@north.dev', name: 'Kabir', role: 'STUDENT' },
];

async function main() {
  // ── accounts ──
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  for (const u of USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, password: passwordHash },
      create: { email: u.email, name: u.name, role: u.role, password: passwordHash },
    });
  }
  console.log(`✓ ${USERS.length} users (password: ${DEMO_PASSWORD})`);

  // ── catalog (providers, topics, courses, modules, materials, skills, roadmaps) ──
  await seedCatalog(prisma);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
