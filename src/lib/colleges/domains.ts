import { prisma } from '@/lib/prisma';

/** Lowercase host form of a domain, or null when it is not one ("@iitb.ac.in" and "IITB.ac.in." both work). */
export function normalizeDomain(input: string): string | null {
  const d = input.trim().toLowerCase().replace(/^@/, '').replace(/\.$/, '');
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && d.length <= 253 ? d : null;
}

/** The domain of an email and each parent of it, longest first: a@cse.iitb.ac.in gives cse.iitb.ac.in, iitb.ac.in, ac.in. */
export function domainCandidates(email: string): string[] {
  const at = email.lastIndexOf('@');
  const host = at < 0 ? null : normalizeDomain(email.slice(at + 1));
  if (!host) return [];
  const parts = host.split('.');
  return parts.slice(0, -1).map((_, i) => parts.slice(i).join('.'));
}

/** The approved college whose domain covers this email (subdomains included), or null. */
export async function collegeForEmail(email: string) {
  const candidates = domainCandidates(email);
  if (candidates.length === 0) return null;
  const rows = await prisma.collegeDomain.findMany({
    where: { domain: { in: candidates }, college: { status: 'APPROVED' } },
    select: { domain: true, college: true },
  });
  // The most specific domain wins.
  rows.sort((a, b) => b.domain.length - a.domain.length);
  return rows[0]?.college ?? null;
}
