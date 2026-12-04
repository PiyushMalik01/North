import { Trophy } from 'lucide-react';
import { Chip } from '@/components/app/ui/Chip';
import { BTN_QUIET, BTN_SOLID } from '@/components/perch/parts';
import type { ChallengeFull, Entry } from './challengeTypes';

interface Props {
  s: Entry;
  c: ChallengeFull;
  mine: boolean;
  busy: boolean;
  run: (what: string, url: string, method: string, body?: unknown) => Promise<boolean>;
}

const LINK = 'min-w-0 break-all font-semibold text-[var(--ink)] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--ink)]';

/** One entry, with the controls its viewer is allowed: vote for a voter, decide for the poster. */
export function EntryRow({ s, c, mine, busy, run }: Props) {
  const judging = c.state === 'judging';
  const vote = `/api/challenges/submissions/${s.id}/vote`;
  const review = (status: 'ACCEPTED' | 'REJECTED', winner?: boolean) =>
    run('save your decision', `/api/challenges/submissions/${s.id}`, 'PATCH', { status, winner });
  const canJudge = c.isPoster && judging && !mine;
  const canVote = judging && !c.isPoster && !mine;

  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-[16px] bg-[var(--panel-2)] p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 break-words text-[14px] font-bold text-[var(--ink)]">{mine ? 'You' : (s.author.name ?? 'A North learner')}</span>
        {s.winner && <Chip variant="solid" hue="gold" icon={Trophy}>Winner</Chip>}
        {s.status === 'ACCEPTED' && !s.winner && <Chip variant="solid" hue="mint">Accepted</Chip>}
        {s.status === 'REJECTED' && <Chip>Not accepted</Chip>}
        {s.status === 'SUBMITTED' && c.state !== 'open' && <Chip>Undecided</Chip>}
        {s.votes !== null && <Chip>{s.votes} {s.votes === 1 ? 'vote' : 'votes'}</Chip>}
      </div>
      <div className="flex min-w-0 flex-col gap-1 text-[12.5px] text-[var(--ink-2)]">
        {s.repoUrl && <span className="min-w-0">Repository: <a href={s.repoUrl} target="_blank" rel="noopener noreferrer" className={LINK}>{s.repoUrl}</a></span>}
        {s.demoUrl && <span className="min-w-0">Demo: <a href={s.demoUrl} target="_blank" rel="noopener noreferrer" className={LINK}>{s.demoUrl}</a></span>}
        {s.note && <p className="whitespace-pre-line break-words">{s.note}</p>}
      </div>
      {(canJudge || canVote) && (
        <div className="flex flex-wrap gap-2">
          {canVote && (
            <button type="button" disabled={busy} aria-pressed={s.iVoted} className={s.iVoted ? BTN_QUIET : BTN_SOLID} onClick={() => void run(s.iVoted ? 'remove your vote' : 'vote', vote, s.iVoted ? 'DELETE' : 'POST')}>
              {s.iVoted ? 'Unvote' : 'Vote'}
            </button>
          )}
          {canJudge && (
            <>
              <button type="button" disabled={busy || s.status === 'ACCEPTED'} className={BTN_SOLID} onClick={() => void review('ACCEPTED', s.winner)}>Accept</button>
              <button type="button" disabled={busy || s.status === 'REJECTED'} className={BTN_QUIET} onClick={() => void review('REJECTED')}>Reject</button>
              {s.status === 'ACCEPTED' && (
                <button type="button" disabled={busy} aria-pressed={s.winner} className={BTN_QUIET} onClick={() => void review('ACCEPTED', !s.winner)}>
                  {s.winner ? 'Remove winner mark' : 'Mark as winner'}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </li>
  );
}
