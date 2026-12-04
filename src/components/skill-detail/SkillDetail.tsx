'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { fetchSkillNode, setSkillLesson, startSkill } from '@/lib/platform/sync';
import { useProgressStore } from '@/store/progressStore';
import { useSkillStore } from '@/store/skillStore';
import { useQuestStore } from '@/store/questStore';
import type { SkillLessonDTO, SkillNodeDetail } from '@/lib/skills/types';
import { Toaster } from '@/components/ui/sonner';
import { SkillHero } from './SkillHero';
import { LessonList } from './LessonList';
import { PrereqRail } from './PrereqRail';
import { ExerciseCta } from './ExerciseCta';
import { PlacementCheck } from './PlacementCheck';
import { DimNotice } from './DimNotice';

interface SkillDetailProps {
  /** The skill as a signed-out visitor sees it, rendered on the server. */
  initial: SkillNodeDetail;
}

/**
 * One skill page.
 *
 * The content is public and arrives with the page. A signed-in learner's own
 * state (which lessons are done, whether the skill is locked) is then read
 * from the server and laid over it. Every write goes to the server and the
 * page shows what the server sends back, so nothing here decides state or XP.
 */
export function SkillDetail({ initial }: SkillDetailProps) {
  const { data: session, status } = useSession();
  const userId = session?.user?.id ?? null;

  const [own, setOwn] = useState<{ userId: string; node: SkillNodeDetail } | null>(null);
  const [pendingLessonId, setPendingLessonId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    void fetchSkillNode(initial.id).then((node) => {
      if (current && node) setOwn({ userId, node });
    });
    return () => {
      current = false;
    };
  }, [userId, initial.id]);

  // State read for one account is never shown to another, or to a visitor.
  const personal = own !== null && own.userId === userId && own.node.id === initial.id;
  const node = personal ? own.node : initial;

  const accept = (result: Awaited<ReturnType<typeof setSkillLesson>>) => {
    if (!result || !userId) return;
    setOwn({ userId, node: result.node });
    // The reply may land after a sign-out or an account switch. XP belongs to
    // whoever made the request, so it is only kept if they are still here.
    const progress = useProgressStore.getState();
    if (result.progress && progress.ownerId === userId) progress.absorb(result.progress);
    // The map and dashboard read the tree, and this write may have moved it.
    void useSkillStore.getState().refresh();
    void useQuestStore.getState().refresh();
  };

  const toggleLesson = async (lesson: SkillLessonDTO) => {
    if (pendingLessonId) return;
    setPendingLessonId(lesson.id);
    accept(await setSkillLesson(node.id, lesson.id, !lesson.completed));
    setPendingLessonId(null);
  };

  const start = async () => {
    if (starting) return;
    setStarting(true);
    accept(await startSkill(node.id));
    setStarting(false);
  };

  const reload = () => {
    if (!userId) return;
    void fetchSkillNode(node.id).then((fresh) => {
      if (fresh) setOwn({ userId, node: fresh });
      void useSkillStore.getState().refresh();
    });
  };

  const canTick = personal && node.state !== 'locked';

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-10 lg:py-12">
      {/* This page sits outside the app shell, so it needs its own toast container. */}
      <Toaster position="top-right" />
      <SkillHero node={node} personal={personal} signedOut={status === 'unauthenticated'} starting={starting} onStart={start} />

      {personal && node.state === 'done' && node.dimmed && <DimNotice lastRecalledAt={node.lastRecalledAt} />}

      <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-14">
        <div className="min-w-0 space-y-10">
          {personal && <PlacementCheck key={node.id} node={node} onPlaced={reload} />}
          <section>
            <Eyebrow>Lessons</Eyebrow>
            <LessonList
              skillSlug={node.slug}
              lessons={node.lessons}
              pendingId={pendingLessonId}
              onToggle={canTick ? toggleLesson : undefined}
            />
            {personal && node.state === 'locked' && (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                You can read ahead, but lessons here only count once the skills this one depends on
                are finished.
              </p>
            )}
          </section>

          {node.topics.length > 0 && (
            <section>
              <Eyebrow>What you&apos;ll cover</Eyebrow>
              <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {node.topics.map((topic) => (
                  <li key={topic} className="flex gap-3 text-sm text-[var(--text-primary)]">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--text-muted)]" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {node.exercise && <ExerciseCta skillSlug={node.slug} exercise={node.exercise} />}
        </div>

        <PrereqRail node={node} personal={personal} />
      </div>
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-center gap-2">
      <span className="h-px w-6 bg-[var(--text-muted)] opacity-60" />
      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
        {children}
      </span>
    </div>
  );
}
