'use client';

import { Check, Gift, Loader2 } from 'lucide-react';
import { Meter } from '@/components/app/ui/Meter';
import { Chip } from '@/components/app/ui/Chip';
import { Panel } from '@/components/app/ui/Panel';
import { cn } from '@/lib/utils';
import type { QuestDTO } from '@/lib/quests/rules';

interface QuestCardProps {
  quest: QuestDTO;
  claiming: boolean;
  /** True while any claim is in flight, so two cannot race. */
  busy: boolean;
  onClaim: (key: string) => void;
}

/** "in 5h", "in 3d". Under an hour is rounded up so it never reads "in 0h". */
export function resetLabel(iso: string | null, now = Date.now()): string {
  if (!iso) return 'Never resets';
  const hours = Math.max(1, Math.ceil((new Date(iso).getTime() - now) / 3_600_000));
  return hours < 24 ? `Resets in ${hours}h` : `Resets in ${Math.ceil(hours / 24)}d`;
}

/**
 * One quest. Progress is what the server counted from the learner's real
 * activity, so there is nothing to tick: the card shows the count, and the
 * claim button lights up once it is reached.
 */
export function QuestCard({ quest, claiming, busy, onClaim }: QuestCardProps) {
  const claimed = quest.state === 'claimed';
  const claimable = quest.state === 'claimable';
  const pct = Math.round((quest.progress / quest.target) * 100);

  return (
    <Panel
      as="article"
      className={cn('flex flex-col gap-4', claimable && 'ring-2 ring-[var(--active)]')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15.5px] font-bold leading-snug text-[var(--ink)]">{quest.title}</h3>
          <p className="mt-0.5 text-[12.5px] leading-[1.45] text-[var(--ink-2)]">
            {quest.description}
          </p>
        </div>
        <Chip variant="solid" hue={claimed ? 'mint' : 'gold'}>
          +{quest.reward} xp
        </Chip>
      </div>

      <Meter
        value={pct}
        height={5}
        hue={claimable || claimed ? 'mint' : 'gold'}
        caption={`${quest.progress} of ${quest.target}`}
      />

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span className="text-[11.5px] font-semibold text-[var(--ink-2)]">
          {claimed ? 'Claimed. ' : ''}
          {resetLabel(quest.resetsAt)}
        </span>

        {claimed ? (
          <span className="flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink-2)]">
            <Check size={14} strokeWidth={2.6} /> Claimed
          </span>
        ) : (
          <button
            type="button"
            disabled={!claimable || busy}
            aria-busy={claiming}
            onClick={() => onClaim(quest.key)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold transition-transform',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]',
              claimable
                ? 'bg-[var(--active)] text-[var(--active-fg)] enabled:hover:scale-105 disabled:cursor-wait'
                : 'cursor-not-allowed bg-[var(--panel-2)] text-[var(--ink-3)]'
            )}
          >
            {claiming ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              claimable && <Gift size={13} strokeWidth={2.3} />
            )}
            {claiming ? 'Claiming' : claimable ? 'Claim' : 'Keep going'}
          </button>
        )}
      </div>
    </Panel>
  );
}
