'use client';

import { motion } from 'framer-motion';
import { Check, Gift } from 'lucide-react';
import { Meter } from '@/components/app/ui/Meter';
import { Chip } from '@/components/app/ui/Chip';
import { cn } from '@/lib/utils';
import { useProgressStore } from '@/store/progressStore';
import type { Quest } from '@/data/platform/spark';

interface QuestCardProps {
  quest: Quest;
}

/**
 * One quest: a checklist you tick as you go, and a claim button that only lights
 * up once every step is done.
 *
 * The claim button used to sit at 40% opacity saying "complete all steps",
 * which read as broken rather than blocked. It now says exactly how many steps
 * are left, and a claimed quest states what it paid out.
 */
export function QuestCard({ quest }: QuestCardProps) {
  const questSteps = useProgressStore((s) => s.questSteps);
  const claimedQuestIds = useProgressStore((s) => s.claimedQuestIds);
  const toggleQuestStep = useProgressStore((s) => s.toggleQuestStep);
  const claimQuest = useProgressStore((s) => s.claimQuest);

  const checkedCount = quest.steps.filter((step) => questSteps[`${quest.id}:${step.id}`]).length;
  const total = quest.steps.length;
  const remaining = total - checkedCount;
  const isComplete = remaining === 0;
  const isClaimed = claimedQuestIds.includes(quest.id);
  const isClaimable = isComplete && !isClaimed;
  const progressPct = total > 0 ? Math.round((checkedCount / total) * 100) : 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col gap-4 rounded-[22px] p-[18px]"
      style={{
        background: 'var(--panel)',
        border: `1px solid ${isClaimable ? 'var(--active)' : 'var(--line)'}`,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15.5px] font-bold leading-snug text-[var(--ink)]">{quest.title}</h3>
          <p className="mt-0.5 text-[12.5px] leading-[1.45] text-[var(--ink-2)]">{quest.detail}</p>
        </div>
        <Chip variant={isClaimed ? 'quiet' : 'solid'} hue={isClaimable ? 'mint' : 'gold'}>
          +{quest.xp} xp
        </Chip>
      </div>

      <ul className="flex flex-col gap-0.5">
        {quest.steps.map((step) => {
          const key = `${quest.id}:${step.id}`;
          const done = questSteps[key] === true;
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => toggleQuestStep(quest.id, step.id)}
                disabled={isClaimed}
                aria-pressed={done}
                className={cn(
                  'flex w-full items-center gap-3 rounded-[12px] px-2.5 py-2 text-left text-[13px] transition-colors',
                  isClaimed ? 'cursor-default' : 'cursor-pointer hover:bg-[var(--panel-2)]',
                )}
              >
                <span
                  className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[6px] transition-colors"
                  style={{
                    background: done ? 'var(--active)' : 'var(--panel-2)',
                    border: done ? 'none' : '1.5px solid var(--line-2)',
                    color: 'var(--active-fg)',
                  }}
                >
                  {done && <Check size={11} strokeWidth={3.2} />}
                </span>
                <span
                  className={cn('leading-snug', done && 'line-through')}
                  style={{ color: done ? 'var(--ink-3)' : 'var(--ink)' }}
                >
                  {step.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <Meter
        value={progressPct}
        height={5}
        hue={isComplete ? 'mint' : 'gold'}
        caption={`${checkedCount} of ${total} steps`}
      />

      <div className="flex items-center justify-between gap-3">
        <span className="text-[11.5px] font-semibold text-[var(--ink-2)]">
          {isClaimed
            ? `Claimed · ${quest.xp} xp banked`
            : isClaimable
              ? 'Every step done — the XP is yours'
              : `${remaining} step${remaining === 1 ? '' : 's'} to go`}
        </span>

        {!isClaimed && (
          <button
            type="button"
            disabled={!isClaimable}
            onClick={() => claimQuest(quest.id, quest.xp, quest.title)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold transition-transform',
              isClaimable ? 'hover:scale-105' : 'cursor-not-allowed',
            )}
            style={
              isClaimable
                ? { background: 'var(--active)', color: 'var(--active-fg)' }
                : { background: 'var(--panel-2)', color: 'var(--ink-3)' }
            }
          >
            {isClaimable && <Gift size={13} strokeWidth={2.3} />}
            {isClaimable ? `Claim ${quest.xp} xp` : 'Locked'}
          </button>
        )}
      </div>
    </motion.article>
  );
}
