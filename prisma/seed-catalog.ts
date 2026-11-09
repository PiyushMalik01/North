/**
 * CLI entry point for the course catalog seeder.
 *
 *   npm run db:seed:catalog
 *
 * Uses the same safety rails as the main seed (see ./seeds/context.ts).
 */
import 'dotenv/config';
import { createContext } from './seeds/context';
import { seedCatalog } from './catalog-seeder';

const ctx = createContext();

seedCatalog(ctx.prisma)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => ctx.close());
