import type { MetadataRoute } from 'next';

/**
 * The previous rules allowed everything, including `/admin` and `/api`.
 * Only the public marketing and catalogue surface should be crawled; the app
 * itself is behind a session and would only produce login redirects in an index.
 */
export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin',
        '/api',
        '/onboarding',
        '/dashboard',
        '/settings',
        '/profile',
        '/halo',
        '/huddle',
        '/ping',
        '/perch',
        '/spark',
        '/drift',
        '/flare',
        '/chart',
        '/field',
        '/prove',
        '/dive',
        '/trace',
        '/codespaces',
      ],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
