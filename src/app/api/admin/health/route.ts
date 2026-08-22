import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/api/guard';
import { route } from '@/lib/api/errors';
import { getActiveProvider } from '@/lib/ai/config';
import { isEncryptionConfigured } from '@/lib/crypto/secrets';

export const dynamic = 'force-dynamic';

export type HealthState = 'healthy' | 'degraded' | 'down';

interface Check {
  id: string;
  label: string;
  state: HealthState;
  detail: string;
  latencyMs?: number;
}

/**
 * Real health checks.
 *
 * The System panel used to render four literal cards, one of which said
 * "Database: Offline - Supabase project unreachable (ENOTFOUND)". That string
 * would have kept showing after the database came back, because nothing was
 * ever checked.
 */
async function checkDatabase(): Promise<Check> {
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const latencyMs = Date.now() - started;
    return {
      id: 'database',
      label: 'Database',
      state: latencyMs > 1_000 ? 'degraded' : 'healthy',
      detail: latencyMs > 1_000 ? 'Reachable but slow.' : 'Reachable.',
      latencyMs,
    };
  } catch (err) {
    console.error('[health] database check failed', err);
    return {
      id: 'database',
      label: 'Database',
      state: 'down',
      detail: 'Query failed. Check DATABASE_URL and the database status.',
      latencyMs: Date.now() - started,
    };
  }
}

async function checkAI(): Promise<Check> {
  try {
    const provider = await getActiveProvider();
    if (!provider) {
      return {
        id: 'ai',
        label: 'AI (nor)',
        state: 'down',
        detail: 'No provider connected. Add a key in AI settings.',
      };
    }
    if (!isEncryptionConfigured()) {
      return {
        id: 'ai',
        label: 'AI (nor)',
        state: 'degraded',
        detail: 'Connected, but SECRETS_ENCRYPTION_KEY is unset so credentials cannot be rotated.',
      };
    }
    return { id: 'ai', label: 'AI (nor)', state: 'healthy', detail: `Connected via ${provider}.` };
  } catch {
    return {
      id: 'ai',
      label: 'AI (nor)',
      state: 'down',
      detail: 'Configuration could not be read.',
    };
  }
}

function checkMigrations(): Promise<Check> {
  // Reported from the database itself so it reflects what is deployed, not what
  // is in the repo.
  return prisma
    .$queryRaw<{ migration_name: string; finished_at: Date | null }[]>`
      SELECT migration_name, finished_at
      FROM "_prisma_migrations"
      ORDER BY finished_at DESC NULLS FIRST
      LIMIT 1
    `
    .then((rows) => {
      const last = rows[0];
      if (!last) {
        return {
          id: 'migrations',
          label: 'Migrations',
          state: 'degraded' as HealthState,
          detail: 'No migrations recorded. The schema may have been applied with db push.',
        };
      }
      if (!last.finished_at) {
        return {
          id: 'migrations',
          label: 'Migrations',
          state: 'down' as HealthState,
          detail: `"${last.migration_name}" did not finish.`,
        };
      }
      return {
        id: 'migrations',
        label: 'Migrations',
        state: 'healthy' as HealthState,
        detail: `Latest: ${last.migration_name}`,
      };
    })
    .catch(() => ({
      id: 'migrations',
      label: 'Migrations',
      state: 'degraded' as HealthState,
      detail: 'No _prisma_migrations table. Run `npm run db:deploy`.',
    }));
}

export const GET = route(async () => {
  await requireAdmin();

  const [database, ai, migrations] = await Promise.all([
    checkDatabase(),
    checkAI(),
    checkMigrations(),
  ]);

  const runtime: Check = {
    id: 'runtime',
    label: 'Runtime',
    state: 'healthy',
    detail: `Node ${process.version} · ${process.env.NODE_ENV ?? 'development'}`,
  };

  const checks = [database, ai, migrations, runtime];
  const worst: HealthState = checks.some((c) => c.state === 'down')
    ? 'down'
    : checks.some((c) => c.state === 'degraded')
      ? 'degraded'
      : 'healthy';

  return NextResponse.json({ overall: worst, checks, checkedAt: new Date().toISOString() });
});
