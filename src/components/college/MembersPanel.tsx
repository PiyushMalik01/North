'use client';

import { useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Chip } from '@/components/app/ui/Chip';
import { Panel } from '@/components/app/ui/Panel';
import { Pills } from '@/components/app/ui/Pills';
import { ConfirmDialog, type Confirm } from '@/components/perch/ConfirmDialog';
import { describe, useLoad } from '@/components/perch/api';
import { BTN_QUIET, BTN_SOLID, ErrorLine, LoadFailed, Skeleton } from '@/components/perch/parts';
import { ROLE_LABEL, VERIFIED_LABEL, useAction, type CollegeRole } from './shared';

interface Row {
  userId: string;
  name: string;
  role: CollegeRole;
  verifiedBy: string | null;
}

const TABS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'ACTIVE', label: 'Active' },
];
const ASSIGNABLE: CollegeRole[] = ['STUDENT', 'TEACHER', 'CLUB_OWNER'];

/** Members of the college, for its admins: approve, remove, set a role. */
export default function MembersPanel({ slug, refreshKey }: { slug: string; refreshKey: number }) {
  const me = useSession().data?.user?.id;
  const [tab, setTab] = useState('PENDING');
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // refreshKey re-keys the url, so teacher decisions show up here too.
  const { data, error, loading, reload } = useLoad<{ items: Row[] }>(`/api/colleges/${slug}/members?status=${tab}&k=${refreshKey}`);
  const act = useAction(reload);
  const patch = (what: string, body: object) =>
    act.run(what, `/api/colleges/${slug}/members`, 'PATCH', body);

  return (
    <Panel as="section" className="min-w-0">
      <h2 ref={heading} tabIndex={-1} className="text-[15px] font-bold tracking-[-0.01em] outline-none">Members</h2>
      <Pills className="mt-3" layoutId="college-members" ariaLabel="Member status" size="sm" options={TABS} value={tab} onChange={setTab} />
      <div className="mt-3">
        {loading && <Skeleton rows={2} />}
        {error && !data && <LoadFailed text={describe(error, 'load the members')} onRetry={reload} />}
        {data && data.items.length === 0 && (
          <p className="text-[13px] text-[var(--ink-2)]">{tab === 'PENDING' ? 'Nobody is waiting for approval.' : 'No active members.'}</p>
        )}
        {data && data.items.length > 0 && (
          <ul aria-label={`${tab === 'PENDING' ? 'Pending' : 'Active'} members`} className="flex flex-col gap-1">
            {data.items.map((m) => (
              <li key={m.userId} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1.5 py-1">
                <div className="min-w-[9rem] flex-1">
                  <p className="break-words text-[14px] font-semibold">{m.name}</p>
                  <p className="text-[12px] text-[var(--ink-2)]">
                    {tab === 'ACTIVE' && m.verifiedBy ? `Verified: ${VERIFIED_LABEL[m.verifiedBy] ?? m.verifiedBy}` : 'Asked to join'}
                  </p>
                </div>
                {tab === 'PENDING' && (
                  <button type="button" className={BTN_SOLID} disabled={act.busy} aria-label={`Approve ${m.name}`} onClick={() => void patch('approve this member', { action: 'approve', userId: m.userId })}>
                    Approve
                  </button>
                )}
                {tab === 'ACTIVE' && (m.role === 'COLLEGE_ADMIN' ? (
                  <Chip variant="solid" hue="gold">{ROLE_LABEL.COLLEGE_ADMIN}</Chip>
                ) : (
                  <select
                    aria-label={`Role of ${m.name}`}
                    value={m.role}
                    disabled={act.busy}
                    className="min-h-10 rounded-full border border-[var(--line-2)] bg-[var(--panel)] px-3 text-[13px] font-semibold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    onChange={(e) => void patch('change the role', { action: 'setRole', userId: m.userId, role: e.target.value })}
                  >
                    {ASSIGNABLE.map((r) => (
                      <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                    ))}
                  </select>
                ))}
                {m.userId !== me && m.role !== 'COLLEGE_ADMIN' && (
                  <button
                    type="button"
                    className={BTN_QUIET}
                    disabled={act.busy}
                    aria-label={`Remove ${m.name}`}
                    onClick={() =>
                      setConfirm({
                        title: `Remove ${m.name}?`,
                        body: 'They lose access to this college and its doubts. They can ask to join again.',
                        label: 'Remove',
                        run: () => patch('remove this member', { action: 'remove', userId: m.userId }),
                      })
                    }
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <ErrorLine text={act.error} />
      <ConfirmDialog confirm={confirm} busy={act.busy} onClose={() => setConfirm(null)} fallback={heading} />
    </Panel>
  );
}
