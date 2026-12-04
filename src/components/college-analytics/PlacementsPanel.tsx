import { Panel } from '@/components/app/ui/Panel';
import { Stat } from '@/components/app/ui/Stat';
import { Bars } from './Bars';
import type { Placements } from './types';

const KIND: Record<string, string> = {
  INTERN: 'Internship',
  FTE: 'Full time',
  INTERN_FTE: 'Intern + full time',
  PPO: 'Pre-placement offer',
  OTHER: 'Other',
};
const month = (m: string) =>
  new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });
const lpa = (n?: number | null) => (n == null ? 'n/a' : `${n % 1 ? n.toFixed(1) : n} LPA`);

/** The college's published placement season, as charts. */
export function PlacementsPanel({ p }: { p: Placements }) {
  const s = p.summary;
  return (
    <div className="flex flex-col gap-3.5">
      <Panel tone="blue">
        <h2 className="text-[15px] font-bold tracking-[-0.01em]">Placements {p.session}</h2>
        <p className="mt-1 text-[12.5px] opacity-70">
          From the placement cell&apos;s published records
          {p.sourceUpdatedAt
            ? `, last updated ${new Date(p.sourceUpdatedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}`
            : ''}
          . Offers, not students: one student can hold more than one.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat value={(s.totalOffersExtended ?? 0).toLocaleString('en-IN')} label="Offers" />
          <Stat value={s.uniqueCompanies ?? p.companies} label="Companies" />
          <Stat value={lpa(s.medianPackageSecuredLPA)} label="Median package" />
          <Stat
            value={lpa(s.highestPackageSecured?.ctcLPA)}
            label="Highest secured"
            hint={s.highestPackageSecured ? `${s.highestPackageSecured.company}` : undefined}
          />
        </div>
      </Panel>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panel>
          <h3 className="text-[14px] font-bold">Offers per 100 students, by branch</h3>
          <p className="mb-3 mt-1 text-[12px] text-[var(--ink-3)]">
            Offers against the branch&apos;s batch size.
          </p>
          <Bars
            label="Offers per 100 students by branch"
            items={p.branches
              .filter((b) => b.offersPer100 !== null)
              .sort((x, y) => y.offersPer100! - x.offersPer100!)
              .map((b) => ({
                label: b.branch,
                value: b.offersPer100!,
                note: `${b.offersPer100} (${b.offers} of ${b.batchStrength})`,
              }))}
          />
        </Panel>
        <Panel>
          <h3 className="text-[14px] font-bold">Full-time packages</h3>
          <p className="mb-3 mt-1 text-[12px] text-[var(--ink-3)]">
            Students selected, by cost to company.
          </p>
          <Bars
            hue="green"
            label="Students selected by package band"
            items={p.ctcBands.map((b) => ({ label: b.label, value: b.offers }))}
          />
        </Panel>
        <Panel>
          <h3 className="text-[14px] font-bold">Top recruiters</h3>
          <p className="mb-3 mt-1 text-[12px] text-[var(--ink-3)]">By students selected.</p>
          <Bars
            hue="purple"
            label="Top recruiters by students selected"
            items={p.topCompanies.slice(0, 10).map((c) => ({
              label: c.company,
              value: c.offers,
              note: `${c.offers}${c.bestCtcLPA ? ` · up to ${lpa(c.bestCtcLPA)}` : ''}`,
            }))}
          />
        </Panel>
        <Panel>
          <h3 className="text-[14px] font-bold">When offers came</h3>
          <p className="mb-3 mt-1 text-[12px] text-[var(--ink-3)]">
            Students selected, by the month the company was announced.
          </p>
          <Bars
            hue="peach"
            label="Students selected by month"
            items={p.byMonth.map((m) => ({ label: month(m.month), value: m.offers }))}
          />
          <p className="mt-4 text-[12px] text-[var(--ink-3)]">
            {p.byKind.map((k) => `${KIND[k.kind] ?? k.kind}: ${k.offers}`).join(' · ')}
            {p.pendingRoles ? ` · ${p.pendingRoles} roles still have results pending` : ''}
          </p>
        </Panel>
      </div>
    </div>
  );
}
