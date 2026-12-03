import { notFound } from 'next/navigation';
import { SkillDetail } from '@/components/skill-detail/SkillDetail';
import { loadPublicSkill } from './load';

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Skill pages are public and come from the database, so they are rendered on
 * request and kept for five minutes rather than built ahead of time. A skill
 * an admin adds or retires shows up without a deploy.
 */
export const revalidate = 300;

/** Nothing is built ahead of time, so the build needs no database. Each page
 *  is rendered on its first request and then served from the cache. */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const skill = await loadPublicSkill(slug);
  if (!skill) return { title: 'Skill - North' };
  return { title: `${skill.name} - North`, description: skill.description };
}

export default async function SkillDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const skill = await loadPublicSkill(slug);
  if (!skill) notFound();

  return <SkillDetail initial={skill} />;
}
