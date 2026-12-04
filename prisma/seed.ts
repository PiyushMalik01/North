import 'dotenv/config';
import { createContext } from './seeds/context';
import { seedUsers } from './seeds/users';
import { seedCatalog } from './catalog-seeder';
import { seedSkills } from './seeds/skills';
import { seedQuestions } from './seeds/questions';
import { seedTracks } from './seeds/tracks';
import { seedSubjects } from './seeds/subjects';
import { seedCommunities } from './seeds/community';
import { seedFlags } from './seeds/flags';
import { seedQuests } from './seeds/quests';
import { seedDemoProgress } from './seeds/demo-progress';
import { seedEvents } from './seeds/events';
import { seedMarket } from './seeds/market';
import { seedThapar } from './seeds/thapar';
import { seedAcademics } from './seeds/academics';
import { seedPapers } from './seeds/papers';
import { papers } from './seeds/data/papers';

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
    await seedTracks(ctx.prisma);
    await seedSubjects(ctx.prisma);
    await seedPapers(ctx.prisma, papers);
    await seedCommunities(ctx.prisma, users, ctx.demo);
    await seedFlags(ctx.prisma);
    await seedQuests(ctx.prisma);
    await seedDemoProgress(ctx.prisma, ctx.demo);
    await seedEvents(ctx.prisma, ctx.demo);
    await seedMarket(ctx.prisma);
    const thaparId = await seedThapar(ctx.prisma, ctx.demo);
    await seedAcademics(ctx.prisma, thaparId, 'thapar-academics.json');
    console.log('Done.');
  } finally {
    await ctx.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
