'use client';

import { Panel } from '@/components/app/ui/Panel';
import { Meter } from '@/components/app/ui/Meter';
import type { RoleView } from '@/lib/careers/types';
import { SkillPill, TrendChip, payBand } from './shared';

/** One curated role: what it is, what it pays, and how much of it the learner has proven. */
export function RoleCard({ role }: { role: RoleView }) {
  const core = role.skills.filter((s) => s.weight === 3);
  const rest = role.skills.filter((s) => s.weight < 3);
  const toLearn = role.skills.filter((s) => s.state !== 'done').length;
  const pay = payBand(role.salaryMinLpa, role.salaryMaxLpa);

  return (
    <Panel tone="white" radius={24} as="article">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-[-0.01em] text-[var(--ink)]">
            {role.title}
          </h2>
          <p className="mt-1 max-w-[60ch] text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
            {role.summary}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TrendChip trend={role.trend} />
          {pay && (
            <span className="text-[13px] font-extrabold text-[var(--ink)] tabular-nums">{pay}</span>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Meter
          value={role.match}
          label="Your match"
          caption={`${role.match}% proven`}
          hue="mint"
          on="theme"
        />
        <Meter
          value={role.demand}
          label="Demand"
          caption={`${role.demand} of 100`}
          hue="peach"
          on="theme"
        />
      </div>

      <p className="mt-2 text-[11px] leading-[1.5] text-[var(--ink-3)]">
        Match counts skills you have proven with a passed test, core skills three times. Demand is
        how often the role appears in postings.
      </p>

      <div className="mt-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">
          Core skills
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {core.map((s) => (
            <SkillPill key={s.nodeId} {...s} />
          ))}
        </div>
        {rest.length > 0 && (
          <>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">
              Also useful
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {rest.map((s) => (
                <SkillPill key={s.nodeId} {...s} />
              ))}
            </div>
          </>
        )}
      </div>

      <p className="mt-4 text-[11.5px] font-semibold text-[var(--ink-3)]">
        {toLearn === 0
          ? 'Every skill proven.'
          : `${toLearn} skill${toLearn === 1 ? '' : 's'} left to prove.`}
        {role.firms.length > 0 && ` Hiring for it: ${role.firms.map((f) => f.name).join(', ')}.`}
      </p>
    </Panel>
  );
}
