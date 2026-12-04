import type { StudentReport } from '@/lib/careers/report';
import { monthYear, yearLabel } from './ReportView';
import { PrintButton } from './PrintButton';

/**
 * A one-page resume built from proven work only. Plain black on white so it
 * prints cleanly; the browser's own print dialog saves it as a PDF.
 */
export function ResumeView({ report, url }: { report: StudentReport; url: string | null }) {
  const line = [report.college, yearLabel(report.year), report.branch].filter(Boolean).join(' · ');
  return (
    <div className="mx-auto w-full max-w-[800px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-[12.5px] text-[var(--ink-2)]">
          Print it or save it as a PDF from the print dialog.
        </p>
        <PrintButton />
      </div>
      <article className="rounded-[20px] border border-[var(--line)] bg-[var(--panel)] p-8 text-[var(--ink)] sm:p-12 print:rounded-none print:border-0 print:p-0">
        <header className="border-b border-[var(--line-2)] pb-5">
          <h1 className="text-[30px] font-extrabold tracking-[-0.02em]">{report.name}</h1>
          {line && <p className="mt-1 text-[14px] text-[var(--ink-2)]">{line}</p>}
          {url && <p className="mt-1 text-[12.5px] text-[var(--ink-2)]">{url}</p>}
          {report.bio && <p className="mt-3 text-[13.5px] leading-[1.55]">{report.bio}</p>}
        </header>

        <section className="mt-6 break-inside-avoid">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-2)]">
            Skills proven by test
          </h2>
          {report.skills.length === 0 ? (
            <p className="mt-2 text-[13px] text-[var(--ink-2)]">None yet.</p>
          ) : (
            <ul className="mt-3 grid gap-x-8 gap-y-1.5 sm:grid-cols-2 print:grid-cols-2">
              {report.skills.map((s) => (
                <li key={s.slug} className="flex justify-between gap-3 text-[13.5px]">
                  <span>{s.name}</span>
                  <span className="font-bold tabular-nums">{s.score}%</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-6 break-inside-avoid">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-2)]">
            Graded code
          </h2>
          {report.code.length === 0 ? (
            <p className="mt-2 text-[13px] text-[var(--ink-2)]">None yet.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-1.5">
              {report.code.map((c) => (
                <li key={c.challengeId} className="flex justify-between gap-3 text-[13.5px]">
                  <span>{c.title}</span>
                  <span className="text-[var(--ink-2)]">
                    {c.language ? `${c.language}, ` : ''}
                    {monthYear(c.passedAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-6 break-inside-avoid">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-2)]">
            Consistency
          </h2>
          <p className="mt-2 text-[13.5px]">
            Level {report.level} on North ({report.xp.toLocaleString('en-IN')} XP), {report.streak}
            -day current streak, learning since {monthYear(report.memberSince)}.
          </p>
        </section>

        <footer className="mt-8 border-t border-[var(--line)] pt-3 text-[11px] text-[var(--ink-3)]">
          Every skill and score above comes from North&apos;s own graded tests, not self-reported.
        </footer>
      </article>
    </div>
  );
}
