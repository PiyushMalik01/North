'use client';

import type { PlayKind } from '@/lib/play/types';
import { cn } from '@/lib/utils';

export const ARCADE_KINDS: { kind: PlayKind; name: string; line: string }[] = [
  { kind: 'PREDICT', name: 'Predict', line: 'Read a short piece of code and pick what it prints.' },
  { kind: 'BUG_HUNT', name: 'Bug hunt', line: 'Find the one line that has the bug.' },
  { kind: 'PARSONS', name: 'Put in order', line: 'Tap shuffled lines of code into the right order.' },
  { kind: 'WAIT_FOR_IT', name: 'Wait for it', line: 'Watch code type itself out and say whether it breaks.' },
  { kind: 'SWIPE_SORT', name: 'Swipe sort', line: 'Swipe lines of code: valid, or an error.' },
  { kind: 'EVENT_LOOP', name: 'Event loop', line: 'Drop each call into sync, microtask or macrotask.' },
  { kind: 'BIG_O', name: 'Big O', line: 'Watch what the code touches and pick how its work grows.' },
  { kind: 'REGEX', name: 'Regex', line: 'Decide which strings a pattern matches.' },
  { kind: 'DUET', name: 'Duet', line: 'Two versions of the same code: pick the one to merge, and say why.' },
  { kind: 'STITCH', name: 'Stitch Nor', line: 'Someone says something wrong about code. Set them straight.' },
];

const ECHO = { kind: 'ECHO' as const, name: 'Echoes', line: 'Recall something you learned a few days ago.' };

/** One plain line per card kind. Echoes join the list only when some are due. */
export function ArcadeList({
  echoes,
  busy,
  onPick,
}: {
  echoes: boolean;
  busy: PlayKind | null;
  onPick: (kind: PlayKind) => void;
}) {
  return (
    <ul className="grid gap-2.5 min-[700px]:grid-cols-2">
      {[...(echoes ? [ECHO] : []), ...ARCADE_KINDS].map((k) => (
        <li key={k.kind}>
          <button
            type="button"
            aria-disabled={busy !== null}
            onClick={() => onPick(k.kind)}
            className={cn(
              'flex min-h-11 w-full flex-col rounded-[18px] bg-[var(--panel)] px-4 py-3 text-left text-[var(--ink)]',
              'border border-[var(--line)] not-aria-disabled:hover:border-[var(--active)]',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]'
            )}
          >
            <span className="text-[15px] font-bold">{k.name}</span>
            <span className="text-[13px] text-[var(--ink-2)]">{busy === k.kind ? 'Getting a card...' : k.line}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
