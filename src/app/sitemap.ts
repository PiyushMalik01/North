import type { MetadataRoute } from 'next';
import { listPublicSlugs } from '@/lib/skills/service';
import { siteUrl } from '@/lib/site-url';

/**
 * Only publicly reachable pages belong here.
 *
 * The previous sitemap listed twelve authenticated app screens (`/dashboard`,
 * `/trace`, `/prove`, …) and omitted every page that is actually public,
 * including the blog and all fifty statically generated skill pages.
 */
/** Skill pages come from the database, so the sitemap is built on request. */
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const lastModified = new Date();

  const marketing: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/blog`, lastModified, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/intro`, lastModified, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/login`, lastModified, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/signup`, lastModified, changeFrequency: 'yearly', priority: 0.5 },
  ];

  const skills: MetadataRoute.Sitemap = [
    { url: `${base}/skills`, lastModified, changeFrequency: 'weekly', priority: 0.8 },
    ...(await listPublicSlugs()).flatMap(({ slug, hasExercise }) => [
      {
        url: `${base}/skills/${slug}`,
        lastModified,
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      },
      ...(hasExercise
        ? [
            {
              url: `${base}/skills/${slug}/exercise`,
              lastModified,
              changeFrequency: 'monthly' as const,
              priority: 0.5,
            },
          ]
        : []),
    ]),
  ];

  return [...marketing, ...skills];
}
