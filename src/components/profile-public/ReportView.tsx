import Link from 'next/link';
import { Award, Code2, Flame, Sparkles, Trophy } from 'lucide-react';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { Panel } from '@/components/app/ui/Panel';
import { Stat } from '@/components/app/ui/Stat';
import type { StudentReport } from '@/lib/careers/report';

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthYear = (iso: string) => {
  const d = new Date(iso);
  return `${MONTH[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

export const yearLabel = (y: number | null) => (y ? `Year ${y}` : null);

/** A learner's proven record. Shared by the public profile; the resume has its own print layout. */
export function ReportView({
  report,
  actions,
  challenges = [],
}: {
  report: StudentReport;
  actions?: React.ReactNode;
  /** Accepted challenge work, dated by the day it was accepted. */
  challenges?: { title: string; slug: string; winner: boolean; at: string }[];
}) {
  const line = [report.college, yearLabel(report.year), report.branch].filter(Boolean).join(' · ');
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
      <Panel tone="white" radius={24} className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <BuiltAvatar value={report.avatar} size={96} label={`${report.name}'s avatar`} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[var(--ink)]">
            {report.name}
          </h1>
          {report.username && (
            <p className="text-[13px] font-semibold text-[var(--ink-3)]">@{report.username}</p>
          )}
          {line && <p className="mt-1 text-[13.5px] text-[var(--ink-2)]">{line}</p>}
          {report.bio && (
            <p className="mt-3 max-w-[60ch] text-[14px] leading-[1.55] text-[var(--ink)]">
              {report.bio}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2 sm:self-start">{actions}</div>}
      </Panel>

      <div className="grid grid-cols-3 gap-3 rounded-[24px] bg-[var(--panel-2)] p-[18px]">
        <Stat value={report.level} label="level" on="theme" />
        <Stat value={report.xp.toLocaleString('en-IN')} label="xp" on="theme" />
        <Stat value={report.streak} label="day streak" on="theme" />
      </div>

      <Panel tone="white" radius={24}>
        <h2 className="flex items-center gap-2 text-[16px] font-bold text-[var(--ink)]">
          <Award size={17} aria-hidden /> Skills proven
        </h2>
        <p className="mt-1 text-[12px] text-[var(--ink-3)]">
          Each one passed in a timed North skill test. Best score shown.
        </p>
        {report.skills.length === 0 ? (
          <p className="mt-4 text-[13px] text-[var(--ink-2)]">No skill tests passed yet.</p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {report.skills.map((s) => (
              <li
                key={s.slug}
                className="flex items-center justify-between gap-3 rounded-[16px] bg-[var(--panel-2)] px-4 py-3"
              >
                <Link
                  href={`/skills/${s.slug}`}
                  className="min-w-0 truncate text-[13.5px] font-semibold text-[var(--ink)] hover:underline"
                >
                  {s.name}
                </Link>
                <span className="shrink-0 text-[13px] font-extrabold text-[var(--ink)] tabular-nums">
                  {s.score}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel tone="white" radius={24}>
        <h2 className="flex items-center gap-2 text-[16px] font-bold text-[var(--ink)]">
          <Code2 size={17} aria-hidden /> Proof of work
        </h2>
        <p className="mt-1 text-[12px] text-[var(--ink-3)]">
          Coding challenges passed against hidden tests, graded on North.
        </p>
        {report.code.length === 0 ? (
          <p className="mt-4 text-[13px] text-[var(--ink-2)]">No graded code passes yet.</p>
        ) : (
          <ul className="mt-4 flex flex-col divide-y divide-[var(--line)]">
            {report.code.map((c) => (
              <li
                key={c.challengeId}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]"
              >
                <span className="font-semibold text-[var(--ink)]">{c.title}</span>
                <span className="text-[var(--ink-3)]">
                  {c.language ? `${c.language} · ` : ''}
                  {monthYear(c.passedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {challenges.length > 0 && (
        <Panel tone="white" radius={24}>
          <h2 className="flex items-center gap-2 text-[16px] font-bold text-[var(--ink)]">
            <Trophy size={17} aria-hidden /> Challenge work
          </h2>
          <p className="mt-1 text-[12px] text-[var(--ink-3)]">Entries to public North challenges that the poster accepted.</p>
          <ul className="mt-4 flex flex-col divide-y divide-[var(--line)]">
            {challenges.map((c) => (
              <li key={c.slug} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]">
                <span className="min-w-0 break-words font-semibold text-[var(--ink)]">{c.title}</span>
                <span className="text-[var(--ink-3)]">
                  {c.winner ? 'Winner · ' : ''}
                  {monthYear(c.at)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <p className="flex items-center justify-center gap-1.5 pb-6 text-[11.5px] text-[var(--ink-3)]">
        <Sparkles size={12} aria-hidden /> On North since {monthYear(report.memberSince)} ·{' '}
        <Flame size={12} aria-hidden />
        {report.rank}
      </p>
    </div>
  );
}
