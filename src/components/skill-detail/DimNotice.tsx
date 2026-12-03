'use client';

import Link from 'next/link';
import { Moon } from 'lucide-react';
import { ROUTES } from '@/constants';
import { useToday } from '@/components/play/useToday';
import { RELIGHT_RUN } from '@/lib/play/rules';

const BUTTON =
  'mt-3 inline-flex min-h-11 items-center rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]';

/** The server's own timestamp as an IST date: this page has no server "today" to count days from. */
const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });

/** Shown on a proven skill that went dim. It never says anything was lost, because nothing was. */
export function DimNotice({ lastRecalledAt }: { lastRecalledAt: string | null }) {
  const { today } = useToday();
  return (
    <section
      aria-label="This skill is dim"
      className="mt-6 flex max-w-2xl items-start gap-3 rounded-[14px] bg-[var(--panel-2)] p-4 text-[var(--ink)]"
    >
      <Moon size={18} aria-hidden className="mt-0.5 shrink-0" />
      <div className="min-w-0 text-[13.5px] leading-[1.5]">
        <h2 className="font-bold">Dim: this skill needs a recall</h2>
        <p className="mt-1">
          You proved this skill. Two recalls in a row were missed or late, so it is dimmed until you recall it right{' '}
          {RELIGHT_RUN} times in a row.
        </p>
        <p className="mt-1">
          The skill stays proven, and your XP and everything it unlocked stay. While it is dim it counts half toward
          your Aura.
        </p>
        {lastRecalledAt && <p className="mt-1 text-[var(--ink-2)]">Last recalled on {day(lastRecalledAt)}.</p>}
        {today?.relightOpen && (
          <Link href={ROUTES.SPARK_RELIGHT} className={BUTTON}>
            Relight
          </Link>
        )}
        {today && !today.relightOpen && (
          <p className="mt-1 text-[var(--ink-2)]">
            Its next Echo will come up in the Stack when it is due, and the relight round opens on Sunday.
          </p>
        )}
      </div>
    </section>
  );
}
