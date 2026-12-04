'use client';

import Link from 'next/link';
import type { DailyBugDTO } from '@/lib/play/dailybug';
import { SECONDARY } from './cards/parts';
import { ShareCopy } from './ShareCopy';

function xpLine(dto: DailyBugDTO, paid: number): string | null {
  if (!dto.solved) return null;
  return paid > 0 ? `+${paid} XP.` : "You found it, but today's practice cap is reached, so this paid 0 XP.";
}

/** The finished bug: the verdict, what was paid, a text to share and the thread. Everything comes from the read. */
export function BugResult({ dto }: { dto: DailyBugDTO }) {
  const xp = xpLine(dto, dto.xp);
  return (
    <section aria-label="Result" className="mt-4">
      <p className="text-[17px] font-extrabold text-[var(--ink)]">{dto.solved ? 'You found the bug.' : 'You missed this one.'}</p>
      {xp && <p className="mt-1 text-[13px] font-semibold text-[var(--ink-2)]">{xp}</p>}
      <p className="mt-2 text-[13px] text-[var(--ink-2)]">A new bug starts tomorrow.</p>
      {dto.share && (
        <>
          <p className="mt-3 whitespace-pre-line break-all rounded-[12px] bg-[var(--panel-2)] p-3 font-mono text-[13px] text-[var(--ink)]">{dto.share}</p>
          <ShareCopy text={dto.share} />
        </>
      )}
      {dto.discussion && (
        <Link href={dto.discussion.href} className={`${SECONDARY} mt-3 inline-flex items-center`}>Talk about this bug</Link>
      )}
    </section>
  );
}
