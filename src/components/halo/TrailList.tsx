'use client';

import { Award, BookOpen, CheckCircle2, Sparkles, Zap } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL, type PastelKey } from '@/components/app/ui/palette';
import { relativeTime, type ActivityEvent } from '@/lib/platform/activity';

const KIND: Record<ActivityEvent['kind'], { icon: typeof Zap; hue: PastelKey }> = {
  material: { icon: BookOpen, hue: 'blue' },
  course: { icon: CheckCircle2, hue: 'mint' },
  prove: { icon: Award, hue: 'salmon' },
  quest: { icon: Zap, hue: 'gold' },
  node: { icon: Sparkles, hue: 'purple' },
  xp: { icon: Zap, hue: 'gold' },
};

/**
 * The trail: what you actually did, newest first.
 *
 * It used to render a fixed list of five events with hardcoded timestamps, the
 * same for everyone. These come from the activity log, which means a new
 * account correctly shows nothing at all.
 */
export function TrailList({
  events,
  status,
}: {
  events: ActivityEvent[];
  /** The activity read: an empty trail is only a fact once it has answered. */
  status: 'loading' | 'ready' | 'failed';
}) {
  return (
    <section
      className="rounded-[24px] p-5"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <h2 className="text-[15px] font-bold text-[var(--ink)]">Your trail</h2>
      <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">
        The last things you finished, in order.
      </p>

      {status !== 'ready' ? (
        <p role={status === 'failed' ? 'alert' : 'status'} className="mt-4 text-[12.5px] font-semibold text-[var(--ink-2)]">
          {status === 'failed' ? 'Your trail is not available right now.' : 'Loading your trail.'}
        </p>
      ) : events.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={BookOpen}
            hue="blue"
            size="inline"
            title="Nothing on the trail yet"
            body="Every lesson, assessment and quest you finish lands here with the XP it paid."
            action={{ label: 'Start a course', href: '/trace/courses' }}
          />
        </div>
      ) : (
        <ol className="mt-4 flex flex-col">
          {events.slice(0, 12).map((ev, i, arr) => {
            const meta = KIND[ev.kind];
            const Icon = meta.icon;
            return (
              <li key={ev.id} className="flex gap-3">
                <span className="relative flex w-7 shrink-0 flex-col items-center">
                  <span
                    className="z-[1] flex h-7 w-7 items-center justify-center rounded-full"
                    style={{ background: PASTEL[meta.hue].fill, color: INK }}
                  >
                    <Icon size={13} strokeWidth={2.1} />
                  </span>
                  {i < Math.min(arr.length, 12) - 1 && (
                    <span
                      className="absolute top-7 h-[calc(100%-1.75rem)] w-[2px]"
                      style={{ background: 'var(--line)' }}
                    />
                  )}
                </span>
                <div className="min-w-0 flex-1 pb-4">
                  <p className="text-[13px] font-semibold leading-snug text-[var(--ink)]">
                    {ev.text}
                    {ev.xp > 0 && (
                      <span className="ml-1.5 text-[12px] font-bold text-[var(--ink-2)]">
                        +{ev.xp} xp
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-[var(--ink-3)]">
                    {relativeTime(ev.at)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
