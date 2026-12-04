'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { AcademicResourceKind } from '@prisma/client';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { ROUTES } from '@/constants';
import { KIND_LABEL, sem } from './labels';
import { useCollegeData } from './useCollege';

interface Resource {
  id: string;
  kind: AcademicResourceKind;
  title: string;
  exam: string | null;
  examYear: number | null;
  url: string;
}
interface SubjectResponse {
  subject: {
    code: string | null;
    name: string;
    year: number;
    semester: number | null;
    branches: string[];
    sourceUrl: string | null;
  };
  groups: { kind: AcademicResourceKind; items: Resource[] }[];
}

/** One subject's study links, grouped by kind. Every link opens where the file lives. */
export function SubjectView({ slug }: { slug: string }) {
  const state = useCollegeData<SubjectResponse>(`library/${encodeURIComponent(slug)}`);
  const s = state.s === 'ready' ? state.data.subject : null;

  return (
    <Page>
      <Link
        href={ROUTES.HUDDLE_COLLEGE_LIBRARY}
        className="mb-3 inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-bold text-[var(--ink-2)] hover:text-[var(--ink)]"
      >
        <ArrowLeft size={14} aria-hidden /> Study library
      </Link>
      <PageHeader
        zone="huddle"
        title={s ? s.name : 'Subject'}
        lead={
          s
            ? `${s.code ? `${s.code} · ` : ''}Year ${s.year} · ${sem(s.semester)} · ${s.branches.join(', ')}`
            : undefined
        }
      />
      {state.s === 'loading' && <Panel className="h-40 animate-pulse">{null}</Panel>}
      {state.s === 'none' && (
        <EmptyState
          title="Join your college first"
          body="The library is for verified members of a college."
        />
      )}
      {state.s === 'error' && <EmptyState title="Something went wrong" body={state.message} />}
      {state.s === 'ready' && (
        <div className="flex flex-col gap-4">
          <nav aria-label="Jump to" className="flex flex-wrap gap-2">
            {state.data.groups.map((g) => (
              <a
                key={g.kind}
                href={`#${g.kind.toLowerCase()}`}
                className="inline-flex min-h-[36px] items-center rounded-full bg-[var(--panel)] px-3.5 text-[12.5px] font-bold"
              >
                {KIND_LABEL[g.kind]}{' '}
                <span className="ml-1.5 text-[var(--ink-3)]">{g.items.length}</span>
              </a>
            ))}
          </nav>
          {state.data.groups.map((g) => (
            <Panel as="section" key={g.kind} className="min-w-0 scroll-mt-24">
              <h2 id={g.kind.toLowerCase()} className="text-[15px] font-bold tracking-[-0.01em]">
                {KIND_LABEL[g.kind]}
              </h2>
              <ul className="mt-3 divide-y divide-[var(--line)]">
                {g.items.map((r) => (
                  <li key={r.id}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="flex min-h-[44px] items-center justify-between gap-3 py-2 text-[13.5px] hover:text-[var(--ink)]"
                    >
                      <span className="min-w-0 break-words">
                        {r.title}
                        {r.exam && (
                          <span className="ml-2 text-[12px] text-[var(--ink-3)]">{r.exam}</span>
                        )}
                      </span>
                      <ArrowUpRight
                        size={14}
                        aria-hidden
                        className="shrink-0 text-[var(--ink-3)]"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
          <p className="text-[12px] text-[var(--ink-3)]">
            Files open on Google Drive or the course site, where students and teachers shared them.
            North links to them and does not copy them.
            {s?.sourceUrl && (
              <>
                {' '}
                Index:{' '}
                <a
                  href={s.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  myherupa.com
                </a>
                .
              </>
            )}
          </p>
        </div>
      )}
    </Page>
  );
}
