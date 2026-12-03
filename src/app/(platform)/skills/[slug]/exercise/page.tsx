import { notFound } from 'next/navigation';
import { ExerciseRunner } from '@/components/exercise/ExerciseRunner';
import { challengesForSkill } from '@/lib/grader';
import { loadPublicSkill } from '../load';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 300;

/** Nothing is built ahead of time, so the build needs no database. Each page
 *  is rendered on its first request and then served from the cache. */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const skill = await loadPublicSkill(slug);
  return { title: skill ? `Exercise - ${skill.name}` : 'Exercise - North' };
}

export default async function ExercisePage({ params }: PageProps) {
  const { slug } = await params;
  const skill = await loadPublicSkill(slug);
  if (!skill?.exercise) notFound();

  return (
    <ExerciseRunner
      skill={{ slug: skill.slug, name: skill.name, exercise: skill.exercise }}
      challenges={challengesForSkill(skill.slug)}
    />
  );
}
