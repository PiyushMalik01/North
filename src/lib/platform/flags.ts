import { prisma } from '@/lib/prisma';
import { DEFAULT_FLAGS, MAINTENANCE_FLAG, ZONE_PATHS } from '@/lib/platform/flag-definitions';

/**
 * Server-side feature flags.
 *
 * These used to live in each admin's localStorage, so "disable a zone for all
 * users" disabled it for exactly one browser and only in the nav — the routes
 * stayed reachable by URL, and maintenance mode enforced nothing at all.
 *
 * Reads are cached briefly so gating a page render does not mean a database
 * round trip per request.
 */

const CACHE_TTL_MS = 15_000;

let cache: { at: number; flags: Record<string, boolean> } | null = null;

function defaults(): Record<string, boolean> {
  return Object.fromEntries(DEFAULT_FLAGS.map((f) => [f.key, f.enabled]));
}

export async function getFlags(): Promise<Record<string, boolean>> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.flags;

  try {
    const rows = await prisma.featureFlag.findMany({ select: { key: true, enabled: true } });
    const flags = { ...defaults() };
    for (const row of rows) flags[row.key] = row.enabled;
    cache = { at: Date.now(), flags };
    return flags;
  } catch (err) {
    // A flag lookup must never take the app down. Fail open to the defaults,
    // which leave every zone on and maintenance mode off.
    console.error('[flags] read failed, using defaults', err);
    return defaults();
  }
}

export async function isEnabled(key: string): Promise<boolean> {
  return (await getFlags())[key] ?? true;
}

export async function isMaintenanceMode(): Promise<boolean> {
  return (await getFlags())[MAINTENANCE_FLAG] === true;
}

/** The zone that owns a path, or null when the path is not zone-gated. */
export function zoneForPath(pathname: string): string | null {
  for (const [zone, href] of Object.entries(ZONE_PATHS)) {
    if (pathname === href || pathname.startsWith(`${href}/`)) return zone;
  }
  return null;
}

export async function setFlag(key: string, enabled: boolean): Promise<void> {
  const known = DEFAULT_FLAGS.find((f) => f.key === key);
  if (!known) throw new Error(`Unknown feature flag: ${key}`);

  await prisma.featureFlag.upsert({
    where: { key },
    update: { enabled },
    create: { key, enabled, description: known.description },
  });
  cache = null;
}

export async function resetFlags(): Promise<void> {
  await prisma.$transaction(
    DEFAULT_FLAGS.map((f) =>
      prisma.featureFlag.upsert({
        where: { key: f.key },
        update: { enabled: f.enabled, description: f.description },
        create: { key: f.key, enabled: f.enabled, description: f.description },
      })
    )
  );
  cache = null;
}

/** Test seam. */
export function invalidateFlagCache(): void {
  cache = null;
}
