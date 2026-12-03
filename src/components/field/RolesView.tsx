'use client';

import { PageHeader } from '@/components/app/ui/PageHeader';
import { Stat } from '@/components/app/ui/Stat';
import { CareersPage } from './shared';
import { RoleCard } from './RoleCard';

/** /field: the curated roles, closest match first. */
export default function RolesView() {
  return (
    <CareersPage
      header={
        <PageHeader
          zone="field"
          title="Roles that fit you"
          lead="Kinds of jobs, the skills each one needs, and how much of each you have already proven. Closest match first."
        />
      }
      rail={(data) => {
        const best = Math.max(0, ...data.roles.map((r) => r.match));
        return (
          <div
            className="grid grid-cols-2 gap-3 rounded-[24px] p-[18px]"
            style={{ background: 'var(--panel-2)' }}
          >
            <Stat value={`${best}%`} label="best match" on="theme" />
            <Stat value={data.roles.length} label="roles tracked" on="theme" />
          </div>
        );
      }}
    >
      {(data) => (
        <div className="flex flex-col gap-4">
          {[...data.roles]
            .sort((a, b) => b.match - a.match || b.demand - a.demand)
            .map((r) => (
              <RoleCard key={r.id} role={r} />
            ))}
        </div>
      )}
    </CareersPage>
  );
}
