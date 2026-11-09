/**
 * Where a session lands after signing in.
 *
 * Pure so it can be tested directly: the destination depends only on the role
 * and the requested `callbackUrl`, never on the request object.
 */

/** Roles that land on the admin surface rather than the student dashboard. */
const ADMIN_ROLES = new Set(['ADMIN']);

export const STUDENT_HOME = '/dashboard';
export const ADMIN_HOME = '/admin';
export const REVIEWER_HOME = '/review';

/**
 * A `callbackUrl` is only honoured when it is a same-origin, single-slash path.
 *
 * `//evil.com` and `https://evil.com` are both accepted by `new URL(x, origin)`
 * and both leave the site, so testing for a leading '/' alone is an open
 * redirect. Backslashes are rejected too: some browsers normalise `/\evil.com`
 * to a protocol-relative URL.
 */
export function safeInternalPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith('/')) return null;
  // The WHATWG URL parser silently strips tab, CR and LF, so `/\t/evil.com`
  // becomes `//evil.com`. Refuse every control character and any backslash.
  if (/[\u0000-\u001F\u007F\\]/.test(value)) return null;
  if (value.startsWith('//')) return null;
  // Belt and braces: whatever the parser makes of it, it must stay on our origin.
  const base = 'https://north.invalid';
  try {
    if (new URL(value, base).origin !== base) return null;
  } catch {
    return null;
  }
  // Never bounce back into the resolver: that is how you build a redirect loop.
  if (value === '/after-login' || value.startsWith('/after-login?')) return null;
  return value;
}

/** The default home for a role, used when there is no usable `callbackUrl`. */
export function homeForRole(role: string | null | undefined): string {
  if (role && ADMIN_ROLES.has(role)) return ADMIN_HOME;
  // Teachers come to North to review proof; their queue is their home.
  if (role === 'TEACHER') return REVIEWER_HOME;
  return STUDENT_HOME;
}

/**
 * The full decision: an explicit destination wins, otherwise the role's home.
 * A student carrying `?callbackUrl=/admin` still gets bounced by the admin
 * layout, so this does not need to re-check authorization.
 */
export function landingPath(role: string | null | undefined, callbackUrl: string | null): string {
  return safeInternalPath(callbackUrl) ?? homeForRole(role);
}
