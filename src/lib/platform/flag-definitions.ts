import { MAIN_ZONES } from '@/constants/zones';

/**
 * The canonical feature-flag list.
 *
 * Zone flags are derived from `constants/zones.ts` so the admin panel can
 * never describe a zone differently from the nav. The hand-written copy in the
 * old System panel disagreed with the real zone for seven of nine entries
 * (it called `perch` a recruiter profile and `flare` a leaderboard, for example).
 */

export const MAINTENANCE_FLAG = 'maintenance';

interface FlagDefinition {
  key: string;
  enabled: boolean;
  description: string;
  /** Zone flags hide a zone; system flags change platform behaviour. */
  kind: 'zone' | 'system';
}

const SYSTEM_FLAGS: FlagDefinition[] = [
  {
    key: MAINTENANCE_FLAG,
    enabled: false,
    description:
      'Blocks every non-admin from the app and shows a maintenance page. Enforced server-side.',
    kind: 'system',
  },
];

const ZONE_FLAGS: FlagDefinition[] = MAIN_ZONES
  // The dashboard is the post-login landing page and cannot be switched off.
  .filter((z) => z.id !== 'nest')
  .map((z) => ({
    key: z.id,
    enabled: true,
    description: z.hint,
    kind: 'zone' as const,
  }));

export const DEFAULT_FLAGS: FlagDefinition[] = [...SYSTEM_FLAGS, ...ZONE_FLAGS];

/** zone id → the path prefix it owns, for the middleware/layout gate. */
export const ZONE_PATHS: Record<string, string> = Object.fromEntries(
  MAIN_ZONES.filter((z) => z.id !== 'nest').map((z) => [z.id, z.href])
);
