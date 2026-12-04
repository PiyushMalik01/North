'use client';

import { useRef, useState } from 'react';
import { Chip } from '@/components/app/ui/Chip';
import { Panel } from '@/components/app/ui/Panel';
import { ConfirmDialog, type Confirm } from '@/components/perch/ConfirmDialog';
import { BTN_QUIET, ErrorLine } from '@/components/perch/parts';
import { ROLE_LABEL, VERIFIED_LABEL, useAction, type MyCollege } from './shared';

type Member = NonNullable<MyCollege['member']>;

/** Your membership, for a pending or an active member, with the way out. */
export default function MemberCard({
  member,
  notice,
  onChange,
  onLeft,
}: {
  member: Member;
  notice: string | null;
  onChange: () => void;
  /** The membership is gone; the hub moves focus to the join panel. */
  onLeft: () => void;
}) {
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const leave = useAction(onChange);
  const heading = useRef<HTMLHeadingElement>(null);
  const active = member.status === 'ACTIVE';

  return (
    <Panel as="section" className="min-w-0">
      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-2)]">
        {active ? 'Your college' : 'Waiting for approval'}
      </p>
      <h2 ref={heading} tabIndex={-1} className="mt-1 break-words text-[20px] font-bold tracking-[-0.01em] outline-none">
        {member.college.name}
      </h2>
      {notice && (
        <p role="status" className="mt-3 rounded-[14px] bg-[var(--panel-2)] px-3 py-2 text-[13px] text-[var(--ink)]">
          {notice}
        </p>
      )}
      {active ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-[var(--ink-2)]">
          <Chip variant="solid" hue="gold">{ROLE_LABEL[member.role]}</Chip>
          <span>
            How you were verified: {(member.verifiedBy && VERIFIED_LABEL[member.verifiedBy]) || 'approval by a college admin'}.
          </span>
        </div>
      ) : (
        <p className="mt-3 text-[13px] leading-[1.55] text-[var(--ink-2)]">
          Your request is sent. A college admin has to approve it before you can see doubts or teach. You can
          cancel and join another college while you wait. A Google sign-in on your college email verifies you at once.
        </p>
      )}
      <div className="mt-4">
        <button
          type="button"
          className={BTN_QUIET}
          disabled={leave.busy}
          onClick={() =>
            setConfirm({
              title: active ? 'Leave this college?' : 'Cancel your request?',
              body: active
                ? 'You will lose access to its doubts and any pending teacher application here is cancelled. You can join again later.'
                : 'Your request to join is withdrawn. You can send a new one any time.',
              label: active ? 'Leave college' : 'Cancel request',
              run: async () => {
                if (await leave.run('leave the college', '/api/colleges/me', 'DELETE')) onLeft();
              },
            })
          }
        >
          {active ? 'Leave college' : 'Cancel request'}
        </button>
      </div>
      <ErrorLine text={leave.error} />
      <ConfirmDialog confirm={confirm} busy={leave.busy} onClose={() => setConfirm(null)} fallback={heading} />
    </Panel>
  );
}
