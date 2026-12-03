'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Clock3, Lock, ShieldCheck } from 'lucide-react';
import { useProgressStore } from '@/store/progressStore';
import { useSnapshot } from '@/lib/dashboard/metrics';
import { assessments, type Assessment } from '@/data/platform/prove';
import { traceNodes } from '@/data/platform/trace';
import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { Meter } from '@/components/app/ui/Meter';
import { Chip } from '@/components/app/ui/Chip';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import AssessmentRunner from './AssessmentRunner';

/**
 * prove — assessments.
 *
 * The list now tells you the things you need before you commit to a test: how
 * many questions, how long it runs, what score passes, which skill it unlocks,
 * and whether you have already cleared it. Code challenges say plainly that
 * they are not built yet rather than sitting there as a dead grey button with
 * no explanation.
 */

const KIND: Record<string, { label: string; blurb: string; hue: 'blue' | 'salmon' | 'purple' }> = {
  quiz: {
    label: 'Multiple choice',
    blurb: 'Untimed. Read the question, pick the answer, see why it was right.',
    hue: 'blue',
  },
  rapid: {
    label: 'Rapid fire',
    blurb: 'Same questions, on a clock. Tests recall rather than reasoning.',
    hue: 'salmon',
  },
  code: {
    label: 'Code challenge',
    blurb: 'Write and run real code against hidden tests.',
    hue: 'purple',
  },
};

export default function ProveView() {
  const searchParams = useSearchParams();
  const passAssessment = useProgressStore((s) => s.passAssessment);
  const passed = useProgressStore((s) => s.passedAssessmentIds);
  const completedNodes = useProgressStore((s) => s.completedNodeIds);
  const snap = useSnapshot();

  const [filter, setFilter] = useState<string>('all');

  // Auto-open from ?a= — lazy initial state, no effect (avoids cascading renders).
  const [active, setActive] = useState<Assessment | null>(() => {
    const id = searchParams.get('a');
    if (!id) return null;
    const found = assessments.find((a) => a.id === id);
    return found && found.kind !== 'code' ? found : null;
  });

  const options: PillOption[] = useMemo(
    () => [
      { value: 'all', label: 'All', count: assessments.length },
      ...Object.entries(KIND).map(([kind, meta]) => ({
        value: kind,
        label: meta.label,
        count: assessments.filter((a) => a.kind === kind).length,
      })),
      { value: 'todo', label: 'Not passed yet', count: assessments.length - passed.length },
    ],
    [passed.length],
  );

  const shown =
    filter === 'all'
      ? assessments
      : filter === 'todo'
        ? assessments.filter((a) => !passed.includes(a.id))
        : assessments.filter((a) => a.kind === filter);

  if (active) {
    return (
      <Page>
        <button
          type="button"
          onClick={() => setActive(null)}
          className="mb-4 flex w-fit items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
        >
          <ArrowLeft size={14} strokeWidth={2.4} />
          All assessments
        </button>
        <div
          className="rounded-[24px] p-5"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <AssessmentRunner
            assessment={active}
            onExit={() => setActive(null)}
            onPassed={() => passAssessment(active.id, active.nodeId)}
          />
        </div>
      </Page>
    );
  }

  return (
    <Page rail={<ProveRail snap={snap} />}>
      <PageHeader
        zone="prove"
        title="Prove what you know"
        lead="Claiming a skill is not the same as having it. Quizzes here are practice for now: a pass is remembered on this device and does not add XP. Coding challenges are graded on the server."
      />

      <Pills
        options={options}
        value={filter}
        onChange={setFilter}
        layoutId="prove-filter"
        ariaLabel="Filter assessments"
        className="mb-5"
      />

      {shown.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          hue="salmon"
          title="Every assessment here is passed"
          body="Nothing left in this filter. Switch to All to review one again, or head back to your path for the next course."
          action={{ label: 'Back to your path', href: '/trace' }}
        />
      ) : (
        Object.entries(KIND).map(([kind, meta]) => {
          const group = shown.filter((a) => a.kind === kind);
          if (group.length === 0) return null;
          return (
            <Section key={kind} title={meta.label} hint={meta.blurb}>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {group.map((a) => (
                  <AssessmentCard
                    key={a.id}
                    assessment={a}
                    isPassed={passed.includes(a.id)}
                    unlocksDone={!!a.nodeId && completedNodes.includes(a.nodeId)}
                    onStart={() => setActive(a)}
                  />
                ))}
              </div>
            </Section>
          );
        })
      )}
    </Page>
  );
}

function AssessmentCard({
  assessment,
  isPassed,
  unlocksDone,
  onStart,
}: {
  assessment: Assessment;
  isPassed: boolean;
  unlocksDone: boolean;
  onStart: () => void;
}) {
  const isCode = assessment.kind === 'code';
  const node = traceNodes.find((n) => n.id === assessment.nodeId);

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col rounded-[22px] p-[18px]"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15.5px] font-bold text-[var(--ink)]">{assessment.title}</h3>
          <p className="mt-1 text-[12px] leading-[1.45] text-[var(--ink-2)]">
            {node
              ? `Proves “${node.title}” on your skill path`
              : 'A standalone check — no skill attached yet'}
          </p>
        </div>
        {isPassed ? (
          <Chip variant="ink" icon={Check}>
            passed
          </Chip>
        ) : (
          <Chip variant="solid" hue={KIND[assessment.kind].hue}>
            practice
          </Chip>
        )}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] font-semibold text-[var(--ink-2)]">
        {isCode ? (
          <span>Hidden tests · not released yet</span>
        ) : (
          <>
            <span>{assessment.questions.length} questions</span>
            <span>{assessment.passPct}% to pass</span>
            {assessment.durationSec ? (
              <span className="flex items-center gap-1">
                <Clock3 size={12} strokeWidth={2.2} />
                {assessment.durationSec}s on the clock
              </span>
            ) : (
              <span>No time limit</span>
            )}
          </>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        {isPassed ? (
          <span className="text-[11.5px] font-semibold" style={{ color: 'var(--ink-3)' }}>
            {unlocksDone ? 'Skill unlocked on your path' : 'Passed — retake any time'}
          </span>
        ) : (
          <span className="text-[11.5px] font-semibold" style={{ color: 'var(--ink-3)' }}>
            {isCode ? 'Coming in a later release' : 'Roughly a minute a question'}
          </span>
        )}

        {isCode ? (
          <span
            className="flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold"
            style={{ background: 'var(--panel-2)', color: 'var(--ink-3)' }}
          >
            <Lock size={12} strokeWidth={2.4} />
            Not yet
          </span>
        ) : (
          <button
            type="button"
            onClick={onStart}
            className="shrink-0 rounded-full px-4 py-2 text-[12.5px] font-bold transition-transform hover:scale-105"
            style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
          >
            {isPassed ? 'Retake' : 'Start'}
          </button>
        )}
      </div>
    </motion.article>
  );
}

function ProveRail({ snap }: { snap: ReturnType<typeof useSnapshot> }) {
  const pct = snap.proves.total ? Math.round((snap.proves.passed / snap.proves.total) * 100) : 0;
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.salmon.fill, color: INK }}>
        <p
          className="text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          Assessments
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {snap.proves.passed}
          <span className="ml-1.5 text-[14px] font-bold">of {snap.proves.total} passed</span>
        </p>
        <div className="mt-3">
          <Meter value={pct} on="ink" caption={`${pct}%`} />
        </div>
        <p className="mt-3 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          A pass is permanent. Retaking one never costs you the skill, so there is no risk in
          checking yourself again later.
        </p>
      </div>

      <Link
        href="/trace/map"
        className="flex items-center gap-3 rounded-[24px] p-[18px] transition-transform hover:scale-[1.01]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]"
          style={{ background: PASTEL.gold.fill, color: INK }}
        >
          <ShieldCheck size={18} strokeWidth={1.9} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-[var(--ink)]">
            {snap.nodes.available.length} skill
            {snap.nodes.available.length === 1 ? '' : 's'} open on your map
          </span>
          <span className="block text-[11.5px] leading-[1.4] text-[var(--ink-2)]">
            See which assessment unlocks what
          </span>
        </span>
      </Link>
    </>
  );
}
