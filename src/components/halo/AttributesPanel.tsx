'use client';

import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Meter } from '@/components/app/ui/Meter';
import type { PastelKey } from '@/components/app/ui/palette';
import { useProgressStore, type AttributeKey } from '@/store/progressStore';
import type { LoadStatus } from '@/lib/dashboard/metrics';

/** What moves each attribute: one line each, matching `src/lib/progress/attributes.ts`. */
const ROWS: { key: AttributeKey; label: string; hue: PastelKey; moves: string }[] = [
  {
    key: 'depth',
    label: 'Depth',
    hue: 'purple',
    moves: 'Your scores on skill tests, and how many of your recent Echoes you recalled correctly.',
  },
  {
    key: 'execution',
    label: 'Execution',
    hue: 'mint',
    moves: 'Coding sections you pass in full, and the practice challenges you pass.',
  },
  {
    key: 'consistency',
    label: 'Consistency',
    hue: 'gold',
    moves: 'How many of the last 28 days you were active, with a small bonus for a running streak.',
  },
  {
    key: 'collaboration',
    label: 'Collaboration',
    hue: 'pink',
    moves: 'Points and awards you earn from other learners, and the study hubs you join.',
  },
  {
    key: 'clarity',
    label: 'Clarity',
    hue: 'blue',
    moves: 'Your marks on reasoning sections, explanations marked got it, and CLEAR awards.',
  },
];

/** The five profile attributes, from the server's progress read. */
export function AttributesPanel({ status }: { status: LoadStatus }) {
  const attributes = useProgressStore((s) => s.attributes);
  const ready = status === 'ready';
  const empty = ready && ROWS.every((r) => attributes[r.key] === 0);

  return (
    <Panel as="section" padded={false} className="flex flex-col p-5">
      <PanelTitle>Attributes</PanelTitle>
      <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">
        {status === 'failed'
          ? 'Your attributes could not be loaded. Reload the page to try again.'
          : empty
            ? 'Nothing to measure yet. Each one fills in as you prove skills, practise and take part.'
            : 'Each one starts from your onboarding answers and then moves only on evidence you earn, out of 100.'}
      </p>

      <ul className="mt-4 flex flex-col gap-4">
        {ROWS.map(({ key, label, hue, moves }) => {
          const value = attributes[key];
          return (
            <li key={key}>
              {ready ? (
                <Meter
                  value={value}
                  label={label}
                  hue={hue}
                  height={7}
                  caption={value === 0 ? 'Not enough yet' : `${value} of 100`}
                />
              ) : (
                <>
                  <p className="mb-1.5 flex items-baseline justify-between gap-3 text-[12px] font-semibold text-[var(--ink)]">
                    {label}
                    <span className="text-[11.5px] font-medium text-[var(--ink-2)]">
                      {status === 'failed' ? 'Not available' : 'Loading'}
                    </span>
                  </p>
                  <span aria-hidden className="block h-[7px] w-full animate-pulse rounded-full bg-[var(--panel-2)]" />
                </>
              )}
              <p className="mt-1.5 text-[11.5px] leading-[1.45] text-[var(--ink-3)]">{moves}</p>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
