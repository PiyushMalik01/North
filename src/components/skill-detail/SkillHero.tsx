'use client';

import Link from 'next/link';
import { ChevronLeft, Check, CircleDashed, Lock, Play, Sprout } from 'lucide-react';
import { Chip } from '@/components/app/ui/Chip';
import { Meter } from '@/components/app/ui/Meter';
import { Panel } from '@/components/app/ui/Panel';
import { Reveal } from '@/components/app/ui/Reveal';
import { BTN_PRIMARY, FOCUS_RING } from '@/components/app/ui/buttons';
import type { NodeState, SkillNodeDetail } from '@/lib/skills/types';
import { SkillTestCta } from './SkillTestCta';

interface SkillHeroProps {
  node: SkillNodeDetail;
  /** True once the signed-in learner's own state has loaded. */
  personal: boolean;
  signedOut: boolean;
  starting: boolean;
  onStart: () => void;
}

const DIFFICULTY = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' } as const;

const STATUS: Record<NodeState, { label: string; hint: string; hue: 'blue' | 'gold' | 'green' | 'peach'; icon: typeof Lock }> = {
  locked: { label: 'Locked for now', hint: 'Finish the skills listed under "Do these first".', hue: 'peach', icon: Lock },
  open: { label: 'Ready to start', hint: 'Nothing is blocking you.', hue: 'blue', icon: Sprout },
  'in-progress': { label: 'In progress', hint: 'You have started the lessons.', hue: 'gold', icon: CircleDashed },
  done: { label: 'Passed', hint: 'You passed the test for this skill.', hue: 'green', icon: Check },
};

export function SkillHero({ node, personal, signedOut, starting, onStart }: SkillHeroProps) {
  const progress = node.lessonsTotal ? Math.round((node.lessonsDone / node.lessonsTotal) * 100) : 0;
  const showProgress = personal && (node.state === 'in-progress' || node.state === 'done');
  const status = STATUS[node.state];
  const label = node.state === 'in-progress' && node.cleared ? 'Lessons done, test next' : status.label;

  return (
    <Reveal as="section">
      <Link
        href="/trace/map"
        className={`-ml-1 mb-4 inline-flex min-h-11 items-center gap-1 rounded-full px-1 text-[12.5px] font-semibold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)] ${FOCUS_RING}`}
      >
        <ChevronLeft size={15} strokeWidth={2.2} />
        Back to your skill map{node.branch ? ` (${node.branch.name})` : ''}
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 max-w-[62ch] flex-1">
          {personal && (
            <Chip icon={status.icon} variant="solid" hue={status.hue} title={status.hint}>
              {label}
            </Chip>
          )}
          <h1 className="mt-2 text-[26px] font-extrabold leading-[1.12] tracking-[-0.02em] text-[var(--ink)] sm:text-[30px]">
            {node.name}
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--ink-2)]">{node.whyNow ?? node.description}</p>
          {personal && <p className="mt-1 text-[12px] text-[var(--ink-3)]">{status.hint}</p>}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {personal && node.state === 'open' && (
            <button type="button" onClick={onStart} disabled={starting} className={BTN_PRIMARY}>
              <Play size={13} strokeWidth={2.5} />
              {starting ? 'Starting' : 'Start this skill'}
            </button>
          )}
          <SkillTestCta node={node} signedOut={signedOut} personal={personal} />
        </div>
      </div>

      <Panel className="mt-5" padded={false}>
        <dl className="grid grid-cols-3 divide-x divide-[var(--line)]">
          <Fact term="Level" value={DIFFICULTY[node.difficulty]} />
          <Fact term="Time to learn" value={`about ${node.estimatedHours}h`} />
          <Fact term="XP for passing" value={`+${node.xp}`} />
        </dl>
        {showProgress && (
          <div className="border-t border-[var(--line)] px-5 py-3.5">
            <Meter
              value={progress}
              hue={node.state === 'done' ? 'green' : 'gold'}
              label="Your lessons"
              caption={`${node.lessonsDone} of ${node.lessonsTotal} done`}
            />
          </div>
        )}
      </Panel>
    </Reveal>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="min-w-0 px-4 py-3.5 sm:px-5">
      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">{term}</dt>
      <dd className="mt-0.5 truncate text-[15px] font-bold tabular-nums text-[var(--ink)] sm:text-[17px]">{value}</dd>
    </div>
  );
}
