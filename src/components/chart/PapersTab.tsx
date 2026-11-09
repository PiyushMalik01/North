'use client';

import { ClipboardCheck, ExternalLink, FileText } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Section } from '@/components/app/ui/Page';
import type { AcademicsSnapshot, ResourceDTO, ResourceKind } from '@/lib/academics/types';

const COPY: Record<ResourceKind, { empty: string; body: string; cta: string; tint: string }> = {
  PYQ: {
    empty: 'No past papers for your subjects yet',
    body: 'Papers appear here when your college uploads them for a course code you are taking. Check your subject codes match the ones on your timetable.',
    cta: 'Open paper',
    tint: 'bg-[var(--c-peach)]',
  },
  MOCK: {
    empty: 'No mock papers for your subjects yet',
    body: 'Mock papers show up here when they are added for one of your course codes. Until then, past papers are the best rehearsal.',
    cta: 'Start mock',
    tint: 'bg-[var(--c-blue)]',
  },
};

/** Admin-uploaded papers, grouped by the student's own subjects. */
export function PapersTab({ data, kind }: { data: AcademicsSnapshot; kind: ResourceKind }) {
  const copy = COPY[kind];
  const papers = data.resources.filter((r) => r.kind === kind);
  const Icon = kind === 'PYQ' ? FileText : ClipboardCheck;

  if (papers.length === 0) {
    return (
      <EmptyState
        icon={Icon}
        hue={kind === 'PYQ' ? 'peach' : 'blue'}
        title={copy.empty}
        body={copy.body}
      />
    );
  }

  const byCode = new Map<string, ResourceDTO[]>();
  for (const p of papers) byCode.set(p.subjectCode, [...(byCode.get(p.subjectCode) ?? []), p]);

  return (
    <>
      {[...byCode.entries()].map(([code, list]) => (
        <Section key={code} title={list[0].subjectName} hint={code}>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {list.map((p) => (
              <li key={p.id}>
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-3 rounded-[20px] bg-[var(--panel)] p-4 ring-1 ring-[var(--line)] transition-colors hover:bg-[var(--panel-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[var(--ink)] ${copy.tint}`}
                  >
                    <Icon size={18} strokeWidth={1.9} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-[var(--ink)]">
                      {p.title}
                    </span>
                    <span className="mt-0.5 block text-[12px] font-semibold text-[var(--ink-2)]">
                      {[p.year, p.durationMin ? `${p.durationMin} minutes` : null]
                        .filter(Boolean)
                        .join(' · ') || 'Undated'}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--panel-2)] px-3.5 py-2 text-[12px] font-bold text-[var(--ink)] group-hover:bg-[var(--panel)]">
                    {copy.cta}
                    <ExternalLink size={13} strokeWidth={2.2} aria-hidden />
                    <span className="sr-only">(opens in a new tab)</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}
