import { Panel } from '@/components/app/ui/Panel';
import { Stat } from '@/components/app/ui/Stat';
import { Bars } from './Bars';
import type { Cohort } from './types';

/** How the college's own students are doing on North. Staff only. */
export function CohortPanel({ c }: { c: Cohort }) {
  if (c.students === 0) {
    return (
      <Panel>
        <h2 className="text-[15px] font-bold">Your students on North</h2>
        <p className="mt-1 text-[13px] text-[var(--ink-2)]">
          No verified students yet. Numbers appear here as students join and verify.
        </p>
      </Panel>
    );
  }
  return (
    <div className="flex flex-col gap-3.5">
      <Panel tone="mint">
        <h2 className="text-[15px] font-bold tracking-[-0.01em]">Your students on North</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat
            value={c.students}
            label="Verified students"
            hint={`${c.activeRecently} active in the last ${c.activeDays} days`}
          />
          <Stat
            value={c.averageReadiness ?? 'n/a'}
            unit={c.averageReadiness !== null ? '/ 100' : undefined}
            label="Average readiness"
            hint={`Across ${c.scoredStudents} students with enough activity to score. Built from proven depth, working code, consistency, clarity and collaboration.`}
          />
          <Stat
            value={c.passRate !== null ? `${c.passRate}%` : 'n/a'}
            label="Skill test pass rate"
            hint={`${c.testsPassed} of ${c.testsTaken} graded skill tests passed`}
          />
          <Stat value={c.skillsProven} label="Skills proven" />
        </div>
      </Panel>
      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panel>
          <h3 className="text-[14px] font-bold">Placement readiness</h3>
          <p className="mb-3 mt-1 text-[12px] text-[var(--ink-3)]">Students in each band.</p>
          <Bars
            hue="mint"
            label="Students by readiness band"
            items={c.readinessBands.map((b) => ({ label: b.label, value: b.count }))}
          />
        </Panel>
        <Panel>
          <h3 className="text-[14px] font-bold">Most proven skills</h3>
          <p className="mb-3 mt-1 text-[12px] text-[var(--ink-3)]">
            Students who passed the skill test.
          </p>
          {c.topSkills.length ? (
            <Bars
              hue="gold"
              label="Most proven skills"
              items={c.topSkills.map((s) => ({ label: s.skill, value: s.students }))}
            />
          ) : (
            <p className="text-[13px] text-[var(--ink-2)]">No skill tests passed yet.</p>
          )}
        </Panel>
        <Panel className="lg:col-span-2">
          <h3 className="text-[14px] font-bold">By branch</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-[12.5px]">
              <thead className="text-[var(--ink-3)]">
                <tr>
                  <th className="py-1.5 font-semibold">Branch</th>
                  <th className="py-1.5 font-semibold">Students</th>
                  <th className="py-1.5 font-semibold">Avg readiness</th>
                  <th className="py-1.5 font-semibold">Skills per student</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {c.byBranch.map((b) => (
                  <tr key={b.branch}>
                    <td className="py-1.5 font-semibold">{b.branch}</td>
                    <td className="py-1.5 tabular-nums">{b.students}</td>
                    <td className="py-1.5 tabular-nums">{b.averageReadiness ?? 'n/a'}</td>
                    <td className="py-1.5 tabular-nums">{b.skillsPerStudent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}
