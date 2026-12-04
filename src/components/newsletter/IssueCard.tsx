import { ArrowUpRight } from 'lucide-react';
import { Panel } from '@/components/app/ui/Panel';
import type { IssueView } from '@/lib/newsletter/types';

/** Day and month in India time, where North's days are counted. */
const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        timeZone: 'Asia/Kolkata',
      })
    : '';

/** One sent issue: the summary and its curated links. */
export function IssueCard({ issue }: { issue: IssueView }) {
  return (
    <Panel tone="white" radius={24} as="article" className="scroll-mt-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">
        {issue.skillName} · {when(issue.sentAt)}
      </p>
      <h2 className="mt-1 text-[17px] font-bold tracking-[-0.01em] text-[var(--ink)]">
        {issue.title}
      </h2>
      <div className="mt-2 space-y-2 text-[13.5px] leading-[1.6] text-[var(--ink-2)]">
        {issue.summary.split(/\n{2,}/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {issue.items.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {issue.items.map((it) => (
            <li key={it.url}>
              <a
                href={it.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start justify-between gap-3 rounded-[16px] bg-[var(--panel-2)] px-4 py-3 focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
              >
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-bold text-[var(--ink)] group-hover:underline">
                    {it.title}
                  </span>
                  {it.note && (
                    <span className="mt-0.5 block text-[12px] text-[var(--ink-2)]">{it.note}</span>
                  )}
                </span>
                <ArrowUpRight
                  size={15}
                  className="mt-0.5 shrink-0 text-[var(--ink-3)]"
                  aria-hidden
                />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
