'use client';

import { ArrowUpRight } from 'lucide-react';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { Chip } from '@/components/app/ui/Chip';
import { CareersPage } from './shared';

/** /field/firms: companies that hire for the tracked roles, with the learner's match for each. */
export default function FirmsView() {
  return (
    <CareersPage
      header={
        <PageHeader
          zone="field"
          title="Companies"
          lead="Companies that hire for the roles North tracks. No posting counts: those go stale in a day, so check each company's careers page."
        />
      }
    >
      {(data) =>
        data.firms.length === 0 ? (
          <p className="text-[13px] text-[var(--ink-2)]">No companies published yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.firms.map((f) => (
              <Panel key={f.id} tone="white" radius={24} as="article" className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-bold text-[var(--ink)]">{f.name}</h2>
                    <p className="text-[11.5px] font-semibold text-[var(--ink-3)]">{f.sector}</p>
                  </div>
                  {f.url && (
                    <a
                      href={f.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[36px] items-center gap-1 rounded-full px-3 text-[11.5px] font-bold text-[var(--ink-2)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
                      style={{ background: 'var(--panel-2)' }}
                    >
                      Website <ArrowUpRight size={12} aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  )}
                </div>
                <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">{f.blurb}</p>
                {f.stack.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {f.stack.map((t) => (
                      <Chip key={t} variant="quiet" on="theme">
                        {t}
                      </Chip>
                    ))}
                  </div>
                )}
                <ul
                  className="mt-3 flex flex-col gap-1 border-t pt-3"
                  style={{ borderColor: 'var(--line)' }}
                >
                  {f.roles.map((r) => (
                    <li
                      key={r.slug}
                      className="flex items-center justify-between gap-3 text-[12.5px]"
                    >
                      <span className="font-semibold text-[var(--ink)]">{r.title}</span>
                      <span className="font-bold text-[var(--ink-3)] tabular-nums">
                        {r.match}% match
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>
            ))}
          </div>
        )
      }
    </CareersPage>
  );
}
