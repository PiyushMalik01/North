/**
 * Where the database tests run.
 *
 * `TEST_DATABASE_URL` wins when set (CI sets it to its Postgres container).
 * Otherwise the tests use a `north_test` database on the local Docker Postgres
 * from `docker-compose.yml`. The tests truncate every table between cases, so
 * anything that is not a local database is refused outright.
 */
const DEFAULT_URL = 'postgresql://north:north@localhost:5433/north_test';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL?.trim() || DEFAULT_URL;
  const host = new URL(url).hostname;
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      `Refusing to run database tests against "${host}". They wipe every table, so the database must be on localhost.`
    );
  }
  return url;
}
