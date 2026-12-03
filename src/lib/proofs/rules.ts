/**
 * Pure rules for bonus XP proofs: the fixed reward per category and the link
 * normalisation that stops the same work being submitted twice.
 */

/** Fixed bonus XP per achievement category. The reviewer approves; they never choose the amount. */
export const BONUS_XP = {
  PROJECT: 200,
  OPEN_SOURCE: 150,
  GSSOC: 300,
  HACKATHON: 400,
} as const;

export type BonusCategory = keyof typeof BONUS_XP;

/**
 * Normalise a proof link so the same work cannot be submitted twice by tweaking
 * the URL: lowercase host, no "www.", no query or fragment, no trailing slash.
 */
export function normalizeProofUrl(raw: string): string {
  const u = new URL(raw.trim());
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const path = u.pathname.replace(/\/+$/, '');
  return `${host}${path}`.toLowerCase();
}
