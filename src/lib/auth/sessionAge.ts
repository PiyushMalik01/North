/**
 * True when a session issued at `issuedAtSeconds` (the JWT `iat`) predates the
 * account's last password change, so the session must be dropped. Pure.
 *
 * `iat` has whole-second precision, so a change in the same second as the
 * sign-in that follows it does not count as earlier.
 */
export function issuedBeforePasswordChange(
  issuedAtSeconds: unknown,
  changedAt: Date | null | undefined
): boolean {
  if (!changedAt || typeof issuedAtSeconds !== 'number') return false;
  return Math.floor(changedAt.getTime() / 1000) > issuedAtSeconds;
}
