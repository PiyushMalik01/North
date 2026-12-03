/**
 * The origin this deployment is actually served from.
 *
 * Three things need an absolute URL that the request cannot supply: the
 * metadata base (canonical and Open Graph links), robots.txt and the sitemap.
 * All three read `NEXT_PUBLIC_APP_URL` and fell back to `http://localhost:3000`.
 *
 * That fallback is wrong in the one place it matters. A deployment whose
 * `NEXT_PUBLIC_APP_URL` is unset, or is still pointing at a developer's
 * machine, publishes a sitemap of localhost links, a robots.txt pointing at a
 * localhost sitemap, and canonical tags nobody can follow, while the build
 * stays green and the pages look fine.
 *
 * So a localhost value is treated as "not configured" whenever the app is not
 * actually running locally, and Vercel's own domain is used instead:
 * `VERCEL_PROJECT_PRODUCTION_URL` is the stable production domain (the right
 * canonical), `VERCEL_URL` is the per-deployment host (correct for previews).
 */
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/** True when the URL points at this machine. An unparseable value is false. */
export function isLoopbackUrl(url: string): boolean {
  return URL.canParse(url) && LOCAL.test(new URL(url).origin);
}

// An unparseable value is no more usable than an absent one.
function isLocal(url: string | undefined): boolean {
  return !url || !URL.canParse(url) || isLoopbackUrl(url);
}

export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL;

  // An explicitly configured real domain always wins.
  if (!isLocal(configured)) return configured!.replace(/\/$/, '');

  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (production) return `https://${production}`;

  const deployment = process.env.VERCEL_URL;
  if (deployment) return `https://${deployment}`;

  // Genuinely local: the configured value, or the conventional dev port.
  return (configured ?? 'http://localhost:3000').replace(/\/$/, '');
}
