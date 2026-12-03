'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Check } from 'lucide-react';
import { ROUTES } from '@/constants';
import { cn } from '@/lib/utils';
import { fetchSkillNode, setSkillLesson } from '@/lib/platform/sync';
import { useProgressStore } from '@/store/progressStore';
import { useSkillStore } from '@/store/skillStore';
import { useQuestStore } from '@/store/questStore';
import type { SkillNodeDetail } from '@/lib/skills/types';
import { Toaster } from '@/components/ui/sonner';
import { LessonFeedback } from './LessonFeedback';

interface LessonActionsProps {
  skillId: string;
  skillSlug: string;
  lessonId: string;
}

/**
 * The learner's own controls for one lesson: tick it, and say if it helped.
 * Keyed by lesson in the page, so nothing carries over to the next lesson.
 */
export function LessonActions({ skillId, skillSlug, lessonId }: LessonActionsProps) {
  const { data: session, status } = useSession();
  const userId = session?.user?.id ?? null;
  const pathname = usePathname();
  const [own, setOwn] = useState<{ userId: string; node: SkillNodeDetail } | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    void fetchSkillNode(skillId).then((node) => {
      if (current && node) setOwn({ userId, node });
    });
    return () => {
      current = false;
    };
  }, [userId, skillId]);

  if (status === 'unauthenticated') {
    return (
      <p className="text-sm text-[var(--text-secondary)]">
        <Link
          href={`${ROUTES.LOGIN}?callbackUrl=${encodeURIComponent(pathname)}`}
          className="text-[var(--accent)] underline underline-offset-2"
        >
          Sign in
        </Link>{' '}
        to track this lesson and tell us if it helped.
      </p>
    );
  }
  // State read for one account is never shown to another.
  const node = own && own.userId === userId ? own.node : null;
  if (!userId || !node) return <div className="h-24" aria-hidden />;

  const done = node.lessons.find((l) => l.id === lessonId)?.completed ?? false;
  const locked = node.state === 'locked';

  const toggle = async () => {
    if (pending || locked) return;
    setPending(true);
    setFailed(false);
    const result = await setSkillLesson(node.id, lessonId, !done);
    setPending(false);
    if (!result) {
      setFailed(true);
      return;
    }
    setOwn({ userId, node: result.node });
    // XP belongs to whoever asked, so it is only kept if they are still here.
    const progress = useProgressStore.getState();
    if (result.progress && progress.ownerId === userId) progress.absorb(result.progress);
    void useSkillStore.getState().refresh();
    void useQuestStore.getState().refresh();
  };

  return (
    <div className="space-y-4">
      <Toaster position="top-right" />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-pressed={done}
          aria-busy={pending}
          // Not `disabled`: keyboard focus should stay on the button while it saves.
          aria-disabled={pending || locked}
          onClick={toggle}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors duration-150',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
            done
              ? 'border-[var(--skill-completed)] bg-[var(--skill-completed)]/10 text-[var(--text-primary)]'
              : 'border-[var(--border-hover)] text-[var(--text-primary)] hover:bg-[var(--surface-1)]',
            (pending || locked) && 'cursor-not-allowed opacity-60'
          )}
        >
          <Check size={14} strokeWidth={3} className={done ? '' : 'opacity-40'} />
          {done ? 'Completed' : 'Mark complete'}
        </button>
        {failed && (
          <p role="alert" className="text-xs text-[var(--text-secondary)]">
            Could not save your progress. Try again.
          </p>
        )}
        {locked && (
          <p className="text-xs text-[var(--text-muted)]">
            You can read ahead. Lessons count once the skills before{' '}
            <Link href={`/skills/${skillSlug}`} className="underline underline-offset-2">
              this one
            </Link>{' '}
            are finished.
          </p>
        )}
      </div>
      <LessonFeedback lessonId={lessonId} />
    </div>
  );
}
