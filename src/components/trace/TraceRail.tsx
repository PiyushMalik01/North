'use client';

import Link from 'next/link';
import { ArrowRight, Compass } from 'lucide-react';
import { Meter } from '@/components/app/ui/Meter';
import { Explain } from '@/components/app/ui/Explain';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { formatMinutes, type Snapshot } from '@/lib/dashboard/metrics';

/**
 * The context column for trace: where you are on the path, what is open, and
 * what you have half-finished. Same rail silhouette as the dashboard so moving
 * between zones does not feel like moving between products.
 */
export function TraceRail({ snap }: { snap: Snapshot }) {
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.blue.fill, color: INK }}>
        <p
          className="text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          Your path
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {snap.nodes.done}
          <span className="ml-1.5 text-[14px] font-bold">of {snap.nodes.total} skills</span>
        </p>
        <div className="mt-3">
          <Meter value={snap.nodes.pct} on="ink" caption={`${snap.nodes.pct}% proven`} />
        </div>
        <p className="mt-3 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          {snap.nextNode
            ? `${snap.nodes.available.length} skill${snap.nodes.available.length === 1 ? ' is' : 's are'} open right now. The nearest is ${snap.nextNode.name}.`
            : snap.nodes.cleared > snap.nodes.done
              ? 'You have finished the lessons of every skill that is open. Assessments to prove them are on the way.'
              : 'Nothing is open yet. Your skill path is still loading or has not been published.'}
        </p>
        {snap.nextNode && (
          <Link
            href={`/skills/${snap.nextNode.slug}`}
            className="mt-4 flex w-fit items-center gap-2 rounded-full px-4 py-2.5 text-[12.5px] font-bold transition-transform hover:scale-[1.03]"
            style={{ background: INK, color: '#fff' }}
          >
            {snap.nextNode.state === 'in-progress' ? 'Continue' : 'Start'} {snap.nextNode.name}
            <ArrowRight size={14} strokeWidth={2.4} />
          </Link>
        )}
      </div>

      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="flex items-center gap-1.5 text-[13.5px] font-bold text-[var(--ink)]">
          In progress
          <Explain text="Courses you have opened at least one lesson in. The time shown is how long the remaining lessons run." />
        </p>

        {snap.courses.inProgress.length === 0 ? (
          <p className="mt-2 text-[12px] leading-[1.5] text-[var(--ink-2)]">
            Nothing started yet. Open any course and tick off the first lesson — it will show up
            here.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-3.5">
            {snap.courses.inProgress.slice(0, 4).map((cp) => (
              <Link key={cp.course.id} href={`/trace/course/${cp.course.id}`} className="block">
                <Meter
                  value={cp.pct}
                  hue="purple"
                  height={5}
                  label={cp.course.title}
                  caption={formatMinutes(cp.minutesLeft)}
                />
              </Link>
            ))}
          </div>
        )}
      </div>

      <Link
        href="/prove"
        className="flex items-center gap-3 rounded-[24px] p-[18px] transition-transform hover:scale-[1.01]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]"
          style={{ background: PASTEL.salmon.fill, color: INK }}
        >
          <Compass size={18} strokeWidth={1.9} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-[var(--ink)]">
            {snap.proves.passed} of {snap.proves.total} skill tests passed
          </span>
          <span className="block text-[11.5px] leading-[1.4] text-[var(--ink-2)]">
            Assessments are what turn a finished course into a proven skill
          </span>
        </span>
        <ArrowRight size={15} strokeWidth={2.2} className="shrink-0 text-[var(--ink-3)]" />
      </Link>
    </>
  );
}
