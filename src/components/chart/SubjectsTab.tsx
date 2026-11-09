'use client';

import { useState } from 'react';
import { BookOpen, Pencil, Plus } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Explain } from '@/components/app/ui/Explain';
import { Meter } from '@/components/app/ui/Meter';
import { formatGpa, summarize } from '@/lib/academics/grades';
import type { AcademicsSnapshot, SemesterDTO, SubjectDTO } from '@/lib/academics/types';
import { ActionButton } from '@/components/app/ui/form';
import { SubjectDialog } from './SubjectDialog';

/**
 * The semester as a marksheet: one row per subject, and the SGPA/CGPA in the
 * footer where a student expects to find them, with the method one tap away.
 */
export function SubjectsTab({
  data,
  semester,
}: {
  data: AcademicsSnapshot;
  semester: SemesterDTO;
}) {
  const [editing, setEditing] = useState<SubjectDTO | 'new' | null>(null);
  const subjects = data.subjects.filter((s) => s.semesterId === semester.id);
  const sem = summarize(subjects);
  const all = summarize(data.subjects);

  return (
    <>
      {subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          hue="green"
          title={`Nothing in Sem ${semester.number} yet`}
          body="Add each subject with its code and credits. Grades can wait until results are out; your SGPA fills in as they arrive."
          className="mb-4"
        />
      ) : (
        <div className="overflow-hidden rounded-[24px] bg-[var(--panel)] ring-1 ring-[var(--line)]">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Subjects in semester {semester.number}</caption>
            <thead className="hidden sm:table-header-group">
              <tr className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ink-2)]">
                <th scope="col" className="px-5 py-3">
                  Subject
                </th>
                <th scope="col" className="px-3 py-3 text-right">
                  Credits
                </th>
                <th scope="col" className="w-[200px] px-3 py-3">
                  Syllabus
                </th>
                <th scope="col" className="px-3 py-3 text-center">
                  Grade
                </th>
                <th scope="col" className="px-3 py-3">
                  <span className="sr-only">Edit</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((s) => (
                <SubjectRow key={s.id} subject={s} onEdit={() => setEditing(s)} />
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-[var(--line-2)] bg-[var(--panel-2)]">
                <td colSpan={5} className="px-5 py-4">
                  <dl className="flex flex-wrap items-baseline gap-x-8 gap-y-3">
                    <Figure label={`SGPA, Sem ${semester.number}`} gpa={sem.gpa} />
                    <Figure label="CGPA, all semesters" gpa={all.gpa} />
                    <Figure
                      label="Credits graded"
                      value={`${sem.gradedCredits} / ${sem.totalCredits}`}
                    />
                    <span className="ml-auto self-center">
                      <Explain text="Each grade is worth points (O = 10, A+ = 9, A = 8, B+ = 7, B = 6, C = 5, P = 4, F = 0). Multiply by the subject's credits, add them up, and divide by the graded credits. Subjects without a grade are left out." />
                    </span>
                  </dl>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <div className="mt-4">
        <ActionButton onClick={() => setEditing('new')}>
          <Plus size={16} strokeWidth={2.4} aria-hidden />
          Add subject
        </ActionButton>
      </div>

      {editing && (
        <SubjectDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          semesterId={semester.id}
          semesterNumber={semester.number}
          subject={editing === 'new' ? null : editing}
        />
      )}
    </>
  );
}

function SubjectRow({ subject: s, onEdit }: { subject: SubjectDTO; onEdit: () => void }) {
  return (
    <tr className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--line)] px-5 py-3.5 first:border-t-0 sm:table-row sm:px-0 sm:py-0">
      <td className="min-w-0 basis-full sm:basis-auto sm:px-5 sm:py-3.5">
        <p className="text-[14px] font-bold text-[var(--ink)]">{s.name}</p>
        <p className="mt-0.5 font-mono text-[11.5px] font-semibold tracking-[0.02em] text-[var(--ink-2)]">
          {s.code}
        </p>
      </td>
      <td className="text-[13px] font-bold tabular-nums text-[var(--ink)] sm:px-3 sm:text-right">
        {s.credits}
        <span className="font-semibold text-[var(--ink-2)] sm:hidden"> credits</span>
      </td>
      <td className="min-w-[140px] flex-1 sm:w-[200px] sm:px-3">
        <Meter
          value={s.syllabusProgress}
          hue={s.syllabusProgress === 100 ? 'mint' : 'green'}
          height={5}
          caption={`${s.syllabusProgress}% covered`}
        />
      </td>
      <td className="sm:px-3 sm:text-center">
        {s.grade ? (
          <span className="inline-flex h-8 min-w-10 items-center justify-center rounded-full bg-[var(--c-mint)] px-2.5 text-[13px] font-extrabold text-[var(--ink)]">
            {s.grade}
          </span>
        ) : (
          <span className="text-[12px] font-semibold text-[var(--ink-2)]">Ongoing</span>
        )}
      </td>
      <td className="ml-auto sm:px-3 sm:text-right">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${s.name}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink-2)] transition-colors hover:bg-[var(--panel-2)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
        >
          <Pencil size={16} strokeWidth={2} aria-hidden />
        </button>
      </td>
    </tr>
  );
}

function Figure({ label, value, gpa }: { label: string; value?: string; gpa?: number | null }) {
  const isGpa = gpa !== undefined;
  return (
    <div>
      <dt className="text-[11.5px] font-bold text-[var(--ink-2)]">{label}</dt>
      {isGpa && gpa === null ? (
        <dd className="mt-1 text-[13px] font-semibold leading-[26px] text-[var(--ink-2)]">
          Fills in as grades arrive
        </dd>
      ) : (
        <dd
          className={
            isGpa
              ? 'mt-0.5 text-[26px] font-extrabold leading-none tabular-nums text-[var(--ink)]'
              : 'mt-0.5 text-[15px] font-bold tabular-nums text-[var(--ink)]'
          }
        >
          {isGpa ? formatGpa(gpa) : value}
        </dd>
      )}
    </div>
  );
}
