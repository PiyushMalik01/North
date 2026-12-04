/** Re-seeds only Thapar's subjects and study links: `npx tsx prisma/seed-academics.ts`. */
import { createContext } from './seeds/context';
import { seedThapar } from './seeds/thapar';
import { seedAcademics } from './seeds/academics';

async function main() {
  const ctx = createContext();
  try {
    const id = await seedThapar(ctx.prisma);
    await seedAcademics(ctx.prisma, id, 'thapar-academics.json');
  } finally {
    await ctx.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
