'use client';

import Link from 'next/link';
import { ArrowRight, Clock3 } from 'lucide-react';
import type { NextStep as Step, Snapshot } from '@/lib/dashboard/metrics';
import { cn } from '@/lib/utils';
import { useRecommendations } from '@/lib/recommend/useRecommendations';

/**
 * "Your next move" - the cream card set into the Your North frame. It answers the question a student actually
 * arrives with. It replaced a decorative sentence ("about 40 minutes from your
 * next unlock") that was true of nobody; the target, the reason and the time
 * cost are all computed from where this learner actually is.
 */
export function NextStep({ snap }: { snap: Snapshot }) {
  const { data, loaded } = useRecommendations();
  const top = data?.recommendations[0];
  // The server's pick wins; the browser's guess is only the fallback.
  const step: Step = top
    ? {
        title: `${top.state === 'in-progress' ? 'Continue' : 'Start'} ${top.name}`,
        why: top.reason,
        href: `/skills/${top.slug}`,
        cta: top.state === 'in-progress' ? 'Continue' : 'Open the skill',
      }
    : snap.nextStep;
  const node = snap.nodes.available.find((n) => step.href === `/skills/${n.slug}`);

  return (
    <div className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-4 rounded-[20px] border border-[var(--line)] bg-[var(--canvas)] px-5 py-4 shadow-[0_14px_30px_-18px_rgba(27,25,23,0.35)] sm:px-6 sm:py-[18px]">
      {/* Hidden, not removed, until the server answers: the card keeps its size and never shows one step then another. */}
      <div className={cn('min-w-0 max-w-[46ch]', !loaded && 'invisible')}>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ink-3)]">
          Your next move
        </p>
        <p className="mt-1.5 text-[20px] font-extrabold leading-[1.2] tracking-[-0.01em] text-[var(--ink)]">
          {step.title}
        </p>
        <p className="mt-1 text-[13px] leading-[1.5] text-[var(--ink-2)]">{step.why}</p>
        {node && node.lessonsTotal > 0 && (
          <p className="mt-1 text-[12px] font-bold tabular-nums text-[var(--ink)]">
            Lesson {Math.min(node.lessonsDone + 1, node.lessonsTotal)} of {node.lessonsTotal}
          </p>
        )}
      </div>

      <div className={cn('flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start', !loaded && 'invisible')}>
        {step.minutes ? (
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-2)]">
            <Clock3 size={13} strokeWidth={2.2} />
            about {step.minutes} min
          </span>
        ) : null}
        <Link
          href={step.href}
          className="flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--ink)] px-5 text-[13.5px] font-bold text-[var(--canvas)] transition-transform hover:scale-[1.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--c-yellow-d)]"
        >
          {step.cta}
          <ArrowRight size={15} strokeWidth={2.4} />
        </Link>
      </div>
    </div>
  );
}

/** The same card before the learner's progress is here (or when it is not coming), so the frame never jumps. */
export function NextStepPlaceholder({ failed }: { failed: boolean }) {
  return (
    <div className="flex min-h-[104px] flex-col justify-center rounded-[20px] border border-[var(--line)] bg-[var(--canvas)] px-5 py-4 shadow-[0_14px_30px_-18px_rgba(27,25,23,0.35)] sm:px-6">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ink-3)]">Your next move</p>
      {failed ? (
        <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--ink-2)]">
          Your picture fills in once your progress loads.
        </p>
      ) : (
        <div className="mt-2.5 space-y-2" aria-hidden>
          <div className="h-4 w-2/3 animate-pulse rounded-full bg-[var(--panel-2)]" />
          <div className="h-3 w-1/2 animate-pulse rounded-full bg-[var(--panel-2)]" />
        </div>
      )}
    </div>
  );
}
