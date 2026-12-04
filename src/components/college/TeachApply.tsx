'use client';

import { useState } from 'react';
import { Panel } from '@/components/app/ui/Panel';
import { BTN_SOLID, ErrorLine } from '@/components/perch/parts';
import { INPUT, useAction, type Application } from './shared';

/** Apply to teach, in your college (`collegeId`) or on North as a whole (null). */
export default function TeachApply({
  collegeId,
  application,
  onChange,
}: {
  collegeId: string | null;
  application: Application | null;
  onChange: () => void;
}) {
  const [note, setNote] = useState('');
  const act = useAction(onChange);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await act.run('send your application', '/api/teachers/applications', 'POST', {
      collegeId: collegeId ?? undefined,
      note: note.trim(),
    });
    if (ok) setNote('');
  };

  return (
    <Panel as="section" className="min-w-0">
      <h2 className="text-[15px] font-bold tracking-[-0.01em]">Teach</h2>
      {application ? (
        <div role="status" className="mt-2 text-[13px] leading-[1.55] text-[var(--ink-2)]">
          <p className="font-semibold text-[var(--ink)]">Your application is waiting for a decision.</p>
          <p className="mt-1 break-words">&ldquo;{application.note}&rdquo;</p>
        </div>
      ) : (
        <>
          <p className="mt-1 text-[13px] leading-[1.55] text-[var(--ink-2)]">
            {collegeId
              ? 'Teachers answer doubts and earn mentor points. Your college admins decide.'
              : 'You can apply to teach on North without a college. A North admin decides.'}
          </p>
          <form onSubmit={(e) => void send(e)} className="mt-3 flex flex-col gap-3">
            <label className="text-[13px] font-semibold">
              Tell us what you can teach
              <textarea
                className={`${INPUT} mt-1.5 min-h-24 font-normal`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                required
                maxLength={1000}
              />
            </label>
            <div>
              <button type="submit" className={BTN_SOLID} disabled={act.busy || !note.trim()}>
                Apply to teach
              </button>
            </div>
          </form>
          <ErrorLine text={act.error} />
        </>
      )}
    </Panel>
  );
}
