import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { PrismaClient, Role } from '@prisma/client';
import { log } from './context';

/**
 * Development accounts.
 *
 * The password is never hardcoded. It comes from `SEED_PASSWORD`, or a random
 * one is generated and printed once. The previous seed committed
 * `north1234` to git and applied it to six accounts including an ADMIN, which
 * meant anyone who read the repo owned the admin panel - and with it the
 * provider API key store.
 *
 * An admin is only created when `SEED_ADMIN_EMAIL` names one, so the default
 * seed cannot leave a privileged account behind.
 */

const STUDENTS: { email: string; name: string }[] = [
  { email: 'piyush@north.dev', name: 'Piyush' },
  { email: 'aanya@north.dev', name: 'Aanya' },
  { email: 'rohan@north.dev', name: 'Rohan' },
  { email: 'meera@north.dev', name: 'Meera' },
  { email: 'kabir@north.dev', name: 'Kabir' },
];

export interface SeededUsers {
  /** email → id */
  ids: Record<string, string>;
}

export async function seedUsers(prisma: PrismaClient): Promise<SeededUsers> {
  const supplied = process.env.SEED_PASSWORD?.trim();
  const password = supplied || crypto.randomBytes(12).toString('base64url');
  const hash = await bcrypt.hash(password, 12);

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() || null;
  const people: { email: string; name: string; role: Role }[] = STUDENTS.map((s) => ({
    ...s,
    role: 'STUDENT' as Role,
  }));
  if (adminEmail) {
    people.unshift({ email: adminEmail, name: 'North Admin', role: 'ADMIN' });
  }
  // A reviewer for the proof-based XP queue. Like the admin, only created when named.
  const teacherEmail = process.env.SEED_TEACHER_EMAIL?.trim().toLowerCase() || null;
  if (teacherEmail && teacherEmail !== adminEmail) {
    people.unshift({ email: teacherEmail, name: 'Prof. Rao', role: 'TEACHER' });
  }

  const ids: Record<string, string> = {};
  for (const person of people) {
    const email = person.email.toLowerCase();
    const user = await prisma.user.upsert({
      where: { email },
      // Do not reset an existing password on re-run - that would lock out
      // whoever is already using the account.
      update: { name: person.name, role: person.role },
      create: {
        email,
        name: person.name,
        role: person.role,
        password: hash,
        profile: { create: { onboardingCompleted: true } },
      },
      select: { id: true },
    });
    // Older seeds created these without a profile.
    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, onboardingCompleted: true },
    });
    ids[email] = user.id;
  }

  log(`✓ ${people.length} accounts${adminEmail ? ` (admin: ${adminEmail})` : ' (no admin)'}`);
  if (!supplied) {
    log(`  generated password for NEW accounts: ${password}`);
    log('  set SEED_PASSWORD to choose your own; existing passwords were left alone.');
  }

  return { ids };
}
