'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Code2, ShieldCheck } from 'lucide-react';
import { ROUTES } from '@/constants';
import { useSnapshot } from '@/lib/dashboard/metrics';
import { useSkillStore, activeTree } from '@/store/skillStore';
import { TrackPicker } from '@/components/trace/TrackPicker';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { Panel } from '@/components/app/ui/Panel';
import { Meter } from '@/components/app/ui/Meter';
import { EmptyState } from '@/components/app/ui/EmptyState';
import type { AssessmentSummary } from '@/lib/assessments/types';
import { SkillTestRow } from './SkillTestRow';
import { testState, type TestState } from './testState';
import { useSkillTests } from './useSkillTests';

/** prove: one skill test per skill on the learner's tree, in the order the tree is drawn. */

const NO_TEST: AssessmentSummary = { name: '', hasTest: false, passPercent: 0, sections: [], best: null, attempt: null, latest: null };

const FILTERS: { value: string; label: string; match: (s: TestState) => boolean }[] = [
  { value: 'all', label: 'All', match: () => true },
  { value: 'todo', label: 'To do', match: (s) => ['new', 'resume', 'below'].includes(s.kind) },
  { value: 'waiting', label: 'In review', match: (s) => s.kind === 'waiting' },
  { value: 'passed', label: 'Passed', match: (s) => s.kind === 'passed' },
];

export default function ProveView() {
  const tree = useSkillStore((s) => activeTree(s.trees, s.track));
  const loadFailed = useSkillStore((s) => s.loadFailed);
  const snap = useSnapshot();
  const [filter, setFilter] = useState('all');

  const nodes = useMemo(
    () => [...(tree?.nodes ?? [])].sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name)),
    [tree]
  );
  const slugs = useMemo(() => nodes.filter((n) => n.state !== 'locked').map((n) => n.slug), [nodes]);
  const { entries, retry } = useSkillTests(slugs);

  const rows = nodes.map((node) => {
    const entry = entries[node.slug];
    const blockers = (node.prerequisiteIds ?? []).flatMap((id) => {
      const pre = nodes.find((n) => n.id === id);
      return pre && pre.state !== 'done' ? [pre.name] : [];
    });
    const summary = entry?.status === 'ready' ? entry.summary : node.state === 'locked' ? NO_TEST : null;
    return { node, entry, state: summary ? testState(node.state, summary, blockers) : null };
  });

  const active = FILTERS.find((f) => f.value === filter) ?? FILTERS[0];
  // Rows still loading stay visible under every filter, so nothing jumps out from under the learner.
  const shown = rows.filter((r) => !r.state || active.match(r.state));
  const count = (f: (typeof FILTERS)[number]) => rows.filter((r) => r.state && f.match(r.state)).length;
  const options: PillOption[] = FILTERS.map((f) => ({
    value: f.value,
    label: f.label,
    count: f.value === 'all' ? nodes.length : count(f),
  }));

  return (
    <Page rail={<ProveRail snap={snap} />}>
      <PageHeader
        zone="prove"
        title="Prove what you know"
        lead="Each skill has a test: a short quiz, a timed rapid-fire round and a written explanation in your own words. Passing it is what marks the skill as done and pays its XP."
      />

      <TrackPicker className="mb-3" />
      <Pills
        options={options}
        value={filter}
        onChange={setFilter}
        layoutId="prove-filter"
        ariaLabel="Filter skill tests"
        className="mb-5"
      />

      {nodes.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          hue="salmon"
          title={loadFailed ? 'Your skills did not load' : 'Loading your skills'}
          body={
            loadFailed
              ? 'Check your connection and reload the page. Your progress is safe.'
              : 'Your skill tests will appear in a moment.'
          }
        />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          hue="salmon"
          title="Nothing in this filter"
          body="Switch to All to see every skill test."
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {shown.map(({ node, entry, state }) => (
            <li key={node.id} className="flex">
              <SkillTestRow
                node={node}
                state={state}
                summary={entry?.status === 'ready' ? entry.summary : null}
                failed={entry?.status === 'error'}
                onRetry={() => void retry(node.slug)}
              />
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}

function ProveRail({ snap }: { snap: ReturnType<typeof useSnapshot> }) {
  const pct = snap.proves.total ? Math.round((snap.proves.passed / snap.proves.total) * 100) : 0;
  return (
    <>
      <Panel tone="salmon">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] opacity-60">Skill tests</p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {snap.proves.passed}
          <span className="ml-1.5 text-[14px] font-bold">of {snap.proves.total} passed</span>
        </p>
        <div className="mt-3">
          <Meter value={pct} on="ink" caption={`${pct}%`} />
        </div>
        <p className="mt-3 text-[12px] leading-[1.5] opacity-70">
          A pass is permanent. Retaking a test never costs you the skill, so there is no risk in
          trying again for a better score.
        </p>
      </Panel>

      <Link
        href={`${ROUTES.PROVE}/code`}
        className="block rounded-[24px] transition-transform hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
      >
        <Panel className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[var(--panel-2)] text-[var(--ink)]">
            <Code2 size={18} strokeWidth={1.9} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold text-[var(--ink)]">Coding challenges</span>
            <span className="block text-[11.5px] leading-[1.4] text-[var(--ink-2)]">
              Graded on the server against hidden tests
            </span>
          </span>
        </Panel>
      </Link>
    </>
  );
}
