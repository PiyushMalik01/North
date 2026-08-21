import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * `DIRECT_URL` is the non-pooled Supabase connection. Migrations, introspection
 * and seeding need it; `prisma generate` does not, which matters because
 * `postinstall` and `next build` both run generate and must not require a
 * database to be reachable.
 */
const directUrl = process.env.DIRECT_URL?.trim();

if (!directUrl && process.env.NODE_ENV !== 'production') {
  // Not fatal — generate still works. Anything that touches the database will
  // fail with Prisma's own "no datasource" error, so say why up front.
  console.warn(
    '[prisma.config] DIRECT_URL is not set. `generate` will work; `migrate`, `db push`, `studio` and `db seed` will not.'
  );
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(directUrl ? { datasource: { url: directUrl } } : {}),
});
