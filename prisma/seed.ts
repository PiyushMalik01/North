import 'dotenv/config';
import { createContext } from './seeds/context';
import { seedUsers } from './seeds/users';
import { seedCatalog } from './catalog-seeder';
import { seedSkills } from './seeds/skills';
import { seedQuestions } from './seeds/questions';
import { seedSubjects } from './seeds/subjects';
import { seedCommunities } from './seeds/community';
import { seedFlags } from './seeds/flags';
import { seedQuests } from './seeds/quests';
import { seedDemoProgress } from './seeds/demo-progress';
import { seedEvents } from './seeds/events';
import { seedMarket } from './seeds/market';
import { seedPapers } from './seeds/papers';
import type { SeedPaper } from './seeds/data/papers/types';

/**
 * The one seed entrypoint. `npm run db:seed`, or `prisma db seed`.
 *
 * There used to be three scripts with an undocumented required order, two of
 * which owned the same table and disagreed about it, and only one of which was
 * wired to `db:seed` - so the default seed left the app unusable.
 *
 * Environment:
 *   SEED_PASSWORD        password for newly created demo accounts (random if unset)
 *   SEED_ADMIN_EMAIL     create an ADMIN with this email (no admin if unset)
 *   SEED_DEMO_CONTENT    "true" to add demo posts, comments, votes and DMs
 *   ALLOW_SEED           "true" to bypass the production guard
 */
async function main(): Promise<void> {
  const ctx = createContext();
  console.log('Seeding North...');

  try {
    const users = await seedUsers(ctx.prisma);
    await seedCatalog(ctx.prisma);
    await seedSkills(ctx.prisma);
    await seedQuestions(ctx.prisma);
    await seedSubjects(ctx.prisma);
    // Dynamic and guarded: the paper data lands on another branch, so the seed still runs without it.
    const dataPath = './seeds/data/papers';
    const data = (await import(dataPath).catch((err: { code?: string }) => {
      if (err.code === 'MODULE_NOT_FOUND' || err.code === 'ERR_MODULE_NOT_FOUND') return null;
      throw err;
    })) as { papers: SeedPaper[] } | null;
    if (data) await seedPapers(ctx.prisma, data.papers);
    await seedCommunities(ctx.prisma, users, ctx.demo);
    await seedFlags(ctx.prisma);
    await seedQuests(ctx.prisma);
    await seedDemoProgress(ctx.prisma, ctx.demo);
    await seedEvents(ctx.prisma, ctx.demo);
    await seedMarket(ctx.prisma);
    console.log('Done.');
  } finally {
    await ctx.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
