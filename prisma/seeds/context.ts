import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

/**
 * Shared client + safety rails for every seed module.
 *
 * Seeding is a development operation. The previous scripts called
 * `deleteMany()` across eight tables with no guard, so pointing one at a live
 * database destroyed every real post, comment, vote and DM.
 */

export interface SeedContext {
  prisma: PrismaClient;
  close: () => Promise<void>;
  /** True when the operator asked for demo posts, threads, and messages. */
  demo: boolean;
}

function assertSafeTarget(url: string): void {
  if (process.env.ALLOW_SEED === 'true') return;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Refusing to seed with NODE_ENV=production. Set ALLOW_SEED=true if this is genuinely what you want.'
    );
  }

  // A pooled Supabase host is almost always the shared/live project.
  if (/\.pooler\.supabase\.com/.test(url) && !/localhost|127\.0\.0\.1/.test(url)) {
    console.warn(
      '[seed] Target looks like a hosted Supabase database. The catalog seeder prunes content rows that are no longer in the catalog, so check that this is the right project.'
    );
  }
}

export function createContext(): SeedContext {
  const url = process.env.DIRECT_URL;
  if (!url) {
    throw new Error('DIRECT_URL is not set. Seeding needs a direct (non-pooled) connection.');
  }
  assertSafeTarget(url);

  const pool = new pg.Pool({ connectionString: url });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  return {
    prisma,
    demo: process.env.SEED_DEMO_CONTENT === 'true',
    // Both have to be released or the process hangs after "Done": the driver
    // adapter owns the pool, so `$disconnect()` alone leaves sockets open.
    close: async () => {
      await prisma.$disconnect();
      await pool.end();
    },
  };
}

export function log(message: string): void {
  console.log(`  ${message}`);
}
