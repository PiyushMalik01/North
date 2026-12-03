import type { Role } from '@prisma/client';

interface TestSession {
  user: { id: string; name: string | null; email: string | null; role: Role };
}

let session: TestSession | null = null;

export function currentSession(): TestSession | null {
  return session;
}

/** Make later handler calls run as this user. */
export function signInAs(user: { id: string; name: string | null; email: string; role: Role }): void {
  session = { user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

export function signOut(): void {
  session = null;
}
