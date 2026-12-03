import type { PrismaClient } from '@prisma/client';
import { DEFAULT_FLAGS } from '../../src/lib/platform/flag-definitions';
import { log } from './context';

/**
 * Platform feature flags.
 *
 * These live in the database, not in each admin's localStorage, so a switch in
 * /admin/system actually applies to everyone. Existing values are never
 * overwritten - only missing keys are inserted.
 */
export async function seedFlags(prisma: PrismaClient): Promise<void> {
  for (const flag of DEFAULT_FLAGS) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: { description: flag.description },
      create: { key: flag.key, enabled: flag.enabled, description: flag.description },
    });
  }
  log(`✓ ${DEFAULT_FLAGS.length} feature flags`);
}
