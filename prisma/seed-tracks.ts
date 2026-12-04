/** Re-seeds only the extra skill tracks: `npx tsx prisma/seed-tracks.ts`. */
import { createContext } from './seeds/context';
import { seedTracks } from './seeds/tracks';

async function main() {
  const ctx = createContext();
  try {
    await seedTracks(ctx.prisma);
  } finally {
    await ctx.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
