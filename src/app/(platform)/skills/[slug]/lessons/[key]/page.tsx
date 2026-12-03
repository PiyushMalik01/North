import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LessonActions } from '@/components/lesson/LessonActions';
import { LessonCheckpoint } from '@/components/lesson/LessonCheckpoint';
import { LessonExplain } from '@/components/lesson/LessonExplain';
import { Markdown } from '@/components/shared/Markdown';
import { youtubeId } from '@/lib/lessons/youtube';
import type { LessonOrigin, SkillLessonDTO } from '@/lib/skills/types';
import { loadPublicSkill } from '../../load';

interface PageProps {
  params: Promise<{ slug: string; key: string }>;
}

/** Public and cached like the skill page. The learner's own state loads in the browser. */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

async function load(slug: string, key: string) {
  const skill = await loadPublicSkill(slug);
  const index = skill ? skill.lessons.findIndex((l) => l.key === key) : -1;
  if (!skill || index < 0) return null;
  return { skill, lesson: skill.lessons[index], prev: skill.lessons[index - 1], next: skill.lessons[index + 1] };
}

export async function generateMetadata({ params }: PageProps) {
  const { slug, key } = await params;
  const found = await load(slug, key);
  return { title: found ? `${found.lesson.title} - ${found.skill.name} - North` : 'Lesson - North' };
}

function originLabel(origin: LessonOrigin, source: string | null): string {
  if (origin === 'NORTH') return 'Written by North';
  if (origin === 'AI') return 'AI-written, reviewed by North';
  return source ? `Curated from ${source}` : 'Curated by North';
}

export default async function LessonPage({ params }: PageProps) {
  const { slug, key } = await params;
  const found = await load(slug, key);
  if (!found) notFound();
  const { skill, lesson, prev, next } = found;
  const video = youtubeId(lesson.url);

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8 lg:py-12">
      <Link
        href={`/skills/${skill.slug}`}
        className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
      >
        <ArrowLeft size={12} /> {skill.name}
      </Link>

      <h1 className="mt-6 text-2xl font-semibold leading-tight text-[var(--text-primary)]">
        {lesson.title}
      </h1>
      <p className="mt-2 text-xs text-[var(--text-muted)]">
        <span className="tabular-nums">{lesson.minutes} min</span>
        <span className="mx-2 opacity-50">·</span>
        {originLabel(lesson.origin, lesson.source)}
      </p>

      {video && (
        <div className="mt-6 aspect-video w-full overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)]">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video}`}
            title={lesson.title}
            loading="lazy"
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full"
          />
        </div>
      )}

      {lesson.body && <Markdown className="mt-6 text-[15px]">{lesson.body}</Markdown>}

      {lesson.url && (
        <a
          href={lesson.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex max-w-full items-center gap-1.5 text-sm text-[var(--accent)] underline underline-offset-2"
        >
          <span className="truncate">Open on {lesson.source ?? hostOf(lesson.url)}</span>
          <ArrowUpRight size={14} className="shrink-0" />
        </a>
      )}

      {lesson.checkpoint && (
        <LessonCheckpoint
          key={`cp-${lesson.id}`}
          lessonId={lesson.id}
          prompt={lesson.checkpoint.prompt}
          options={lesson.checkpoint.options}
        />
      )}
      {lesson.explainPrompt && (
        <LessonExplain key={`ex-${lesson.id}`} lessonId={lesson.id} prompt={lesson.explainPrompt} />
      )}

      <div className="mt-8 border-t border-[var(--border-color)] pt-6">
        {/* Keyed so a move to the next lesson starts with a clean slate. */}
        <LessonActions key={lesson.id} skillId={skill.id} skillSlug={skill.slug} lessonId={lesson.id} />
      </div>

      <nav aria-label="Lessons" className="mt-8 grid gap-3 sm:grid-cols-2">
        {prev ? <Step slug={skill.slug} lesson={prev} dir="prev" /> : <span />}
        {next ? <Step slug={skill.slug} lesson={next} dir="next" /> : <span />}
      </nav>
    </div>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'the original site';
  }
}

function Step({ slug, lesson, dir }: { slug: string; lesson: SkillLessonDTO; dir: 'prev' | 'next' }) {
  const Arrow = dir === 'prev' ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={`/skills/${slug}/lessons/${encodeURIComponent(lesson.key)}`}
      className={cn(
        'flex min-w-0 items-center gap-3 rounded-lg border border-[var(--border-color)] px-4 py-3 text-sm transition-colors hover:bg-[var(--surface-1)]',
        dir === 'next' && 'flex-row-reverse text-right sm:col-start-2'
      )}
    >
      <Arrow size={14} className="shrink-0 text-[var(--text-muted)]" />
      <span className="min-w-0">
        <span className="block text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {dir === 'prev' ? 'Previous' : 'Next'}
        </span>
        <span className="block truncate text-[var(--text-primary)]">{lesson.title}</span>
      </span>
    </Link>
  );
}
