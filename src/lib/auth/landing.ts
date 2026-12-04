/**
 * Where a session lands after signing in.
 *
 * Pure so it can be tested directly: the destination depends only on the role
 * and the requested `callbackUrl`, never on the request object.
 */

const STUDENT_HOME = '/dashboard';
const ADMIN_HOME = '/admin';
const RECRUITER_HOME = '/recruit';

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
  if (value.startsWith('//')) return null;
  // Control characters, whitespace and backslashes are stripped or rewritten by URL parsers.
  if (/[\x00-\x20\x7f\\]/.test(value)) return null;
  // Never bounce back into the resolver: that is how you build a redirect loop.
  if (value === '/after-login' || value.startsWith('/after-login?')) return null;
  return value;
}

/** The default home for a role, used when there is no usable `callbackUrl`. */
export function homeForRole(role: string | null | undefined): string {
  if (role === 'ADMIN') return ADMIN_HOME;
  // A recruiter has no student journey: the student home would send them into onboarding.
  if (role === 'RECRUITER') return RECRUITER_HOME;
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
