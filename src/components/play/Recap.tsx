import Link from 'next/link';
import { ROUTES } from '@/constants';
import { Panel } from '@/components/app/ui/Panel';
import { useToday } from './useToday';
import type { StackRecap } from '@/lib/play/types';

/** End of the Stack. The line is the point: there is no further card. */
export function Recap({ recap }: { recap: StackRecap }) {
  const xp = useToday().today?.practiceXp;
  return (
    <Panel tone="mint" className="text-center">
      <p className="text-[22px] font-extrabold">aaj ka ho gaya</p>
      <p className="mt-2 text-[15px] font-semibold">
        {recap.correct} of {recap.total} right. Best combo {recap.bestCombo}.
      </p>
      {recap.weakSpot && (
        <p className="mt-1 text-[14px]">apna weak spot: {recap.weakSpot}</p>
      )}
      {xp && (
        <p className="mt-1 text-[13px]">
          Practice today: {xp.earned} of {xp.cap} XP.
        </p>
      )}
      <Link
        href={ROUTES.DASHBOARD}
        className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
      >
        Back to your nest
      </Link>
    </Panel>
  );
}
