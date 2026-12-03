/** Public handles for /u/[username]. Pure, shared by the route and the settings form. */

export const USERNAME_RE = /^[a-z0-9_]{3,24}$/;

/** Handles that would read as North itself or collide with a page. */
const RESERVED = new Set([
  'admin',
  'administrator',
  'north',
  'nor',
  'support',
  'help',
  'staff',
  'team',
  'root',
  'system',
  'api',
  'login',
  'signup',
  'settings',
  'profile',
  'recruit',
  'recruiter',
  'resume',
  'me',
  'null',
  'undefined',
]);

/** Lower-cases and trims; the caller validates the result. */
export const normaliseUsername = (raw: string) => raw.trim().toLowerCase();

/** Why a handle cannot be used, or null when it can. */
export function usernameProblem(name: string): string | null {
  if (!USERNAME_RE.test(name)) return 'Use 3 to 24 lower case letters, digits or underscores';
  if (RESERVED.has(name)) return 'That name is reserved';
  return null;
}

/** The printable address of a public profile, without the scheme. */
export function profileAddress(username: string): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? '')
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '');
  return `${base || 'north'}/u/${username}`;
}
