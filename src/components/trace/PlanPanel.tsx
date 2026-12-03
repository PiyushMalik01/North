'use client';

import Link from 'next/link';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { usePlan } from '@/lib/recommend/usePlan';
import { PlanHours } from './PlanHours';

const hours = (h: number) => `${Number.isInteger(h) ? h : h.toFixed(1)}h`;

/** What is left to learn, cut into 1, 3 and 6 month targets from the student's weekly time. */
export function PlanPanel() {
  const { plan, loaded, saving, saveHours } = usePlan();
  if (!plan) {
    return loaded ? (
      <p className="mb-3.5 text-[12.5px] text-[var(--ink-2)]">Could not load your plan. Reload to try again.</p>
    ) : null;
  }

  const later = plan.buckets.find((b) => b.id === 'later');
  const columns = plan.buckets.filter((b) => b.id !== 'later');

  return (
    <Panel as="section" className="mb-3.5">
      <PanelTitle>Your plan</PanelTitle>
      {plan.totalHours === 0 ? (
        <p className="mt-3 text-[12.5px] text-[var(--ink-2)]">Everything is done. Nothing left to plan.</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div>
              <p className="text-[13.5px] font-semibold text-[var(--ink)]">
                At {plan.weeklyHours} hours a week you finish everything in about {plan.weeks}{' '}
                {plan.weeks === 1 ? 'week' : 'weeks'}.
              </p>
              {plan.assumedHours && (
                <p className="text-[12px] text-[var(--ink-2)]">We assumed {plan.weeklyHours} hours a week. Set yours.</p>
              )}
            </div>
            {/* Keyed so the field follows the saved value. */}
            <PlanHours key={plan.weeklyHours} weeklyHours={plan.weeklyHours} saving={saving} onSave={(h) => void saveHours(h)} />
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 min-[700px]:grid-cols-3">
            {columns.map((b) => (
              <Panel key={b.id} tone="cream" radius={18} as="div">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[13px] font-extrabold text-[var(--ink)]">{b.label}</h3>
                  <span className="text-[12px] font-bold tabular-nums text-[var(--ink-2)]">{hours(b.hours)}</span>
                </div>
                {b.nodes.length === 0 ? (
                  <p className="mt-2 text-[12px] text-[var(--ink-2)]">Nothing lands here.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {b.nodes.map((n) => (
                      <li key={n.nodeId} className="flex items-baseline gap-2">
                        <Link href={`/skills/${n.slug}`} title={n.name} className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[var(--ink)]">
                          {n.name}
                        </Link>
                        <span className="shrink-0 text-[12px] tabular-nums text-[var(--ink-2)]">{hours(n.hoursLeft)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            ))}
          </div>

          {later && later.nodes.length > 0 && (
            <p className="mt-3 text-[12px] text-[var(--ink-2)]">
              Later: {later.nodes.length} more {later.nodes.length === 1 ? 'skill' : 'skills'}, {hours(later.hours)} in all.
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
