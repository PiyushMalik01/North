'use client';

import { useEffect, useState } from 'react';

import { LANGUAGES, type Language } from '@/lib/grader/languages';
import { timeAgo } from '@/lib/huddle/time';
import { RoastPanel } from './RoastPanel';
import { fetchCodeHistory, fetchCodeSubmission, type CodeSubmissionRow } from '@/lib/platform/sync';

/** The language a row can be loaded into, or null when this challenge has no starter for it. */
function loadable(row: CodeSubmissionRow, offered: Language[]): Language | null {
  const l = row.language as Language | null;
  return l && offered.includes(l) ? l : null;
}

function name(row: CodeSubmissionRow): string {
  return row.language ? (LANGUAGES[row.language as Language]?.label ?? row.language) : 'Unknown';
}

function verdict(row: CodeSubmissionRow): string {
  if (row.passed) return 'Passed';
  return row.passedCount === null || row.total === null
    ? 'Not passed'
    : `${row.passedCount} of ${row.total} tests`;
}

/**
 * Earlier submissions for one challenge. Loaded when first opened and again after each
 * submission (`refreshKey`). Load hands the source up; the parent decides about the editor.
 */
export function CodeHistory({
  challengeId,
  offered,
  refreshKey,
  grading,
  onLoad,
}: {
  challengeId: string;
  offered: Language[];
  refreshKey: number;
  /** A submission is being graded: Load waits. */
  grading: boolean;
  onLoad: (language: Language, source: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<CodeSubmissionRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // One roast at a time: the row whose roast is open.
  const [roasting, setRoasting] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let live = true;
    void fetchCodeHistory(challengeId).then((out) => {
      if (!live) return;
      setError(out.ok ? null : out.message);
      if (out.ok) setRows(out.value.submissions);
    });
    return () => {
      live = false;
    };
  }, [open, challengeId, refreshKey]);

  async function load(row: CodeSubmissionRow, language: Language) {
    // One Load at a time: every button is disabled while this one is in flight.
    setLoading(true);
    const out = await fetchCodeSubmission(row.id);
    setLoading(false);
    if (out.ok) onLoad(language, out.value.source);
    else setError(out.message);
  }

  return (
    <details
      className="mt-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)]"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer px-4 py-3 text-[13px] font-semibold text-[var(--ink)]">
        History
      </summary>
      <div className="border-t border-[var(--line)] px-4 py-2 text-[12.5px] text-[var(--ink-2)]">
        {error && <p role="alert">{error}</p>}
        {rows?.length === 0 && <p>No submissions yet.</p>}
        <ul>
          {rows?.map((row) => {
            const target = loadable(row, offered);
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-3 py-1.5">
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-semibold text-[var(--ink)]">
                    {name(row)}
                  </span>
                  {' - '}
                  {verdict(row)}
                  {' - '}
                  {timeAgo(row.createdAt)}
                </span>
                <button
                  type="button"
                  disabled={!target || loading || grading}
                  aria-label={`Load the ${name(row)} submission from ${timeAgo(row.createdAt)}`}
                  title={
                    target
                      ? undefined
                      : row.language
                        ? 'This challenge has no starter for this language'
                        : 'The language of this old submission was not recorded'
                  }
                  onClick={() => target && void load(row, target)}
                  className="rounded-full border border-[var(--line)] px-3 py-1 text-[12px] font-semibold text-[var(--ink)] transition hover:bg-[var(--panel-2)] disabled:opacity-50"
                >
                  Load
                </button>
                {row.passed && row.language === 'javascript' && (
                  <button
                    type="button"
                    aria-expanded={roasting === row.id}
                    onClick={() => setRoasting(row.id)}
                    disabled={roasting === row.id}
                    className="min-h-11 rounded-full border border-[var(--line)] px-3 py-1 text-[12px] font-semibold text-[var(--ink)] transition hover:bg-[var(--panel-2)] disabled:opacity-50"
                  >
                    Roast my code
                  </button>
                )}
                {roasting === row.id && <RoastPanel submissionId={row.id} onClose={() => setRoasting(null)} />}
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}
