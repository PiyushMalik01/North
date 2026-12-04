'use client';

import { useRef } from 'react';
import { Panel } from '@/components/app/ui/Panel';
import { describe, useLoad } from '@/components/perch/api';
import { BTN_QUIET, BTN_SOLID, ErrorLine, LoadFailed, Skeleton } from '@/components/perch/parts';
import { useAction } from './shared';

interface Row {
  id: string;
  note: string;
  user: { id: string; name: string | null };
}

/** Pending teacher applications for the college, for its admins. */
export default function ApplicationsPanel({ collegeId, onDecided }: { collegeId: string; onDecided: () => void }) {
  const { data, error, loading, reload } = useLoad<{ items: Row[] }>(`/api/teachers/applications?collegeId=${collegeId}`);
  const act = useAction(() => {
    reload();
    onDecided();
  });
  const heading = useRef<HTMLHeadingElement>(null);
  // The decided row disappears, so focus moves to the panel heading.
  const decide = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    const ok = await act.run('save your decision', `/api/teachers/applications/${id}`, 'PATCH', { decision });
    if (ok) heading.current?.focus();
  };

  return (
    <Panel as="section" className="min-w-0">
      <h2 ref={heading} tabIndex={-1} className="text-[15px] font-bold tracking-[-0.01em] outline-none">Teacher applications</h2>
      <div className="mt-3">
        {loading && <Skeleton rows={2} />}
        {error && !data && <LoadFailed text={describe(error, 'load the applications')} onRetry={reload} />}
        {data && data.items.length === 0 && <p className="text-[13px] text-[var(--ink-2)]">No applications are waiting.</p>}
        {data && data.items.length > 0 && (
          <ul aria-label="Teacher applications" className="flex flex-col gap-3">
            {data.items.map((a) => (
              <li key={a.id} className="flex flex-col gap-2">
                <p className="break-words text-[14px] font-semibold">{a.user.name ?? '(no name)'}</p>
                <p className="break-words text-[13px] text-[var(--ink-2)]">{a.note}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={BTN_SOLID} disabled={act.busy} aria-label={`Approve ${a.user.name ?? 'applicant'} as teacher`} onClick={() => void decide(a.id, 'APPROVED')}>
                    Approve
                  </button>
                  <button type="button" className={BTN_QUIET} disabled={act.busy} aria-label={`Reject ${a.user.name ?? 'applicant'}`} onClick={() => void decide(a.id, 'REJECTED')}>
                    Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ErrorLine text={act.error} />
    </Panel>
  );
}
