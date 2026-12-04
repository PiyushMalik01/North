import { Flame } from 'lucide-react';
import { Section } from '@/components/app/ui/Page';
import { KIND_META } from './FlareAtoms';
import { EVENT_KINDS, formatWhen, type EventItem } from './types';

const HUE_BG: Record<string, string> = {
  purple: 'bg-[var(--c-purple)]',
  salmon: 'bg-[var(--c-salmon)]',
  blue: 'bg-[var(--c-blue)]',
  mint: 'bg-[var(--c-mint)]',
};

const MEANING: Record<(typeof EVENT_KINDS)[number], string> = {
  HACKATHON: 'build something over a weekend, in a team',
  CONTEST: 'timed problems, ranked at the end',
  WORKSHOP: 'someone teaches, you follow along',
  MEETUP: 'informal, in person or on a call',
};

/** `mine` is what you are registered for among the next events; null while it loads. */
export function FlareRail({ mine }: { mine: EventItem[] | null }) {
  return (
    <>
      <div className="on-pastel rounded-[24px] bg-[var(--c-salmon)] p-[18px] text-[var(--ink)]">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">
          You are registered for
        </p>
        {mine === null ? (
          <p className="mt-2 text-[12.5px] text-[var(--ink-2)]">Checking...</p>
        ) : (
          <>
            <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
              {mine.length}
              <span className="ml-1.5 text-[14px] font-bold">upcoming event{mine.length === 1 ? '' : 's'}</span>
            </p>
            {mine.length === 0 ? (
              <p className="mt-2.5 text-[12px] leading-[1.5] text-[var(--ink-2)]">
                Nothing yet. Registering is free and you can cancel from the same button.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {mine.map((e) => (
                  <li key={e.slug} className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="min-w-0 break-words text-[12.5px] font-bold">{e.title}</span>
                    <span className="shrink-0 text-[11.5px] text-[var(--ink-2)]">
                      {formatWhen(e.startsAt, null)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <Section title="What the kinds mean" className="mt-0">
        <ul className="flex flex-col gap-2.5 rounded-[24px] bg-[var(--panel-2)] p-[18px]">
          {EVENT_KINDS.map((k) => {
            const meta = KIND_META[k];
            const Icon = meta.icon;
            return (
              <li key={k} className="flex items-center gap-2.5">
                <span className={`on-pastel flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] text-[var(--ink)] ${HUE_BG[meta.hue]}`}>
                  <Icon size={13} />
                </span>
                <span className="text-[12.5px] text-[var(--ink-2)]">
                  <span className="font-bold text-[var(--ink)]">{meta.label}</span> - {MEANING[k]}
                </span>
              </li>
            );
          })}
        </ul>
      </Section>

      <div className="flex items-center gap-2.5 rounded-[24px] border border-[var(--line)] bg-[var(--panel)] p-[18px]">
        <Flame size={16} strokeWidth={2} className="shrink-0 text-[var(--ink-3)]" />
        <p className="text-[11.5px] leading-[1.45] text-[var(--ink-2)]">
          Events are the fastest way to get something real on your profile. One weekend beats a month of tutorials.
        </p>
      </div>
    </>
  );
}
