import type { MetadataRoute } from 'next';
import { getAllSlugs } from '@/data/curriculum';

/**
 * Only publicly reachable pages belong here.
 *
 * The previous sitemap listed twelve authenticated app screens (`/dashboard`,
 * `/trace`, `/prove`, …) and omitted every page that is actually public,
 * including the blog and all fifty statically generated skill pages.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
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
    ...getAllSlugs().flatMap((slug) => [
      {
        url: `${base}/skills/${slug}`,
        lastModified,
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      },
      {
        url: `${base}/skills/${slug}/exercise`,
        lastModified,
        changeFrequency: 'monthly' as const,
        priority: 0.5,
      },
    ]),
  ];

  return [...marketing, ...skills];
}
