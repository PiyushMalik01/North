import Link from 'next/link';
import { Building2, Gift } from 'lucide-react';
import { Chip } from '@/components/app/ui/Chip';
import { ROUTES } from '@/constants';
import { STATE_LABEL, when, type ChallengeItem } from './challengeTypes';

const MINE = { SUBMITTED: 'You entered', ACCEPTED: 'Your entry was accepted', REJECTED: 'Your entry was not accepted' } as const;
const HUE = { upcoming: 'blue', open: 'mint', judging: 'gold', closed: 'salmon' } as const;

/** One challenge in the list: the whole card opens it. */
export function ChallengeCard({ c }: { c: ChallengeItem }) {
  return (
    <Link
      href={`${ROUTES.FLARE_CHALLENGES}/${c.slug}`}
      className="flex h-full min-w-0 flex-col gap-3 rounded-[22px] border border-[var(--line)] bg-[var(--panel)] p-[18px] transition-colors hover:border-[var(--line-2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Chip variant="solid" hue={HUE[c.state]}>{STATE_LABEL[c.state]}</Chip>
        {c.college && <Chip icon={Building2}>{c.college.name}</Chip>}
        {c.mySubmission && <Chip variant="ink">{MINE[c.mySubmission]}</Chip>}
      </div>
      <div className="min-w-0">
        <h3 className="break-words text-[16px] font-bold leading-tight text-[var(--ink)]">{c.title}</h3>
        {c.sponsor && <p className="mt-0.5 break-words text-[11.5px] font-semibold text-[var(--ink-3)]">Sponsored by {c.sponsor}</p>}
      </div>
      <p className="line-clamp-3 break-words text-[12.5px] leading-[1.55] text-[var(--ink-2)]">{c.brief}</p>
      <div className="mt-auto flex flex-col gap-1 text-[12px] text-[var(--ink-2)]">
        {c.prize && (
          <span className="flex items-start gap-1.5"><Gift size={13} className="mt-0.5 shrink-0" aria-hidden /> <span className="min-w-0 break-words">{c.prize}</span></span>
        )}
        <span>{c.state === 'upcoming' ? `Opens ${when(c.opensAt)}` : `Closes ${when(c.closesAt)}`}</span>
        {c.submissionCount !== null && <span>{c.submissionCount} {c.submissionCount === 1 ? 'entry' : 'entries'}</span>}
      </div>
    </Link>
  );
}
