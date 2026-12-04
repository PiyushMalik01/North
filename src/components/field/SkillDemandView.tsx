'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Meter } from '@/components/app/ui/Meter';
import { CareersPage, SkillPill } from './shared';

/** /field/market: which skills the curated roles ask for most. */
export default function SkillDemandView() {
  return (
    <CareersPage
      header={
        <PageHeader
          zone="field"
          title="Skill demand"
          lead="Every skill on North, ranked by how much the tracked roles ask for it. The top skill is 100; a core skill counts three times a nice-to-have."
        />
      }
    >
      {(data) => (
        <ol className="flex flex-col gap-2.5">
          {data.skills.map((s, i) => (
            <li
              key={s.nodeId}
              className="grid items-center gap-3 rounded-[20px] p-4 sm:grid-cols-[minmax(0,1fr)_220px]"
              style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-6 text-[12px] font-bold text-[var(--ink-3)] tabular-nums">
                    {i + 1}
                  </span>
                  <SkillPill slug={s.slug} name={s.name} state={s.state} />
                </div>
                <p className="mt-1.5 pl-8 text-[11.5px] leading-[1.5] text-[var(--ink-3)]">
                  {s.coreIn > 0 ? `Core for ${s.coreIn} role${s.coreIn === 1 ? '' : 's'}. ` : ''}
                  Asked for by{' '}
                  {s.roles.map((r, j) => (
                    <span key={r.slug}>
                      {j > 0 && ', '}
                      <Link
                        href="/field"
                        className="font-semibold text-[var(--ink-2)] hover:underline"
                      >
                        {r.title}
                      </Link>
                    </span>
                  ))}
                  .
                </p>
              </div>
              <Meter value={s.demand} caption={`${s.demand} of 100`} hue="peach" on="theme" />
            </li>
          ))}
        </ol>
      )}
    </CareersPage>
  );
}
