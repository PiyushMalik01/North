import { execSync } from 'node:child_process';
import pg from 'pg';
import { testDatabaseUrl } from './url';

/**
 * Runs once before the database tests: make sure the test database exists and
 * carries the full migration history. Applying migrations here means the tests
 * run against exactly the schema a deploy would produce.
 */
export default async function setup(): Promise<void> {
  const url = testDatabaseUrl();
  const target = new URL(url);
  const database = target.pathname.slice(1);

  const admin = new URL(url);
  admin.pathname = '/postgres';
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const found = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
    if (found.rowCount === 0) {
      // Identifiers cannot be bound as parameters; the name is restricted instead.
      if (!/^[a-z0-9_]+$/.test(database)) throw new Error(`Unexpected database name: ${database}`);
      await client.query(`CREATE DATABASE ${database}`);
    }
  } finally {
    await client.end();
  }

  execSync('npx prisma migrate deploy', {
    stdio: 'pipe',
    env: { ...process.env, DIRECT_URL: url, DATABASE_URL: url },
  });
}
