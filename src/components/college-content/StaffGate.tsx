'use client';

import { useCallback, useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ROUTES } from '@/constants';
import { staffCollege, type MeResponse, type StaffCollege } from '@/lib/college-content/logic';
import { call, failOf } from './api';

type Gate = { s: 'loading' } | { s: 'staff'; college: StaffCollege } | { s: 'out' } | { s: 'denied' } | { s: 'error'; message: string };

/**
 * Lets only staff of a verified college through. `onStatus` is for the children:
 * a 403 from any call drops the page back to the "not staff" state, so a member
 * whose role changed mid-session does not meet an error loop.
 */
export function StaffGate({ children }: { children: (c: { college: StaffCollege; onStatus: (status: number) => void }) => React.ReactNode }) {
  const [gate, setGate] = useState<Gate>({ s: 'loading' });
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let live = true;
    void call<MeResponse>('/api/colleges/me', 'GET').then((r) => {
      if (!live) return;
      if (r.data) {
        const college = staffCollege(r.data);
        setGate(college ? { s: 'staff', college } : { s: 'denied' });
      } else if (r.status === 401) setGate({ s: 'out' });
      else setGate({ s: 'error', message: failOf(r).message });
    });
    return () => { live = false; };
  }, [tries]);

  const onStatus = useCallback((status: number) => { if (status === 403) setGate({ s: 'denied' }); }, []);

  if (gate.s === 'staff') return <>{children({ college: gate.college, onStatus })}</>;
  return (
    <Page>
      <PageHeader zone="huddle" title="College content" lead="Subjects and past papers for your college." />
      {gate.s === 'loading' && <div role="status" aria-label="Loading" className="h-40 animate-pulse rounded-[24px] bg-[var(--panel-2)]" />}
      {gate.s === 'out' && <EmptyState icon={Lock} title="Sign in to continue" body="You were signed out." action={{ label: 'Sign in', href: ROUTES.LOGIN }} />}
      {gate.s === 'denied' && (
        <EmptyState icon={Lock} title="This page is for college staff" body="Only teachers and college admins of a verified college can manage its subjects and past papers." action={{ label: 'Back to the college page', href: ROUTES.HUDDLE_COLLEGE }} />
      )}
      {gate.s === 'error' && <EmptyState icon={Lock} title="This did not load" body={gate.message} action={{ label: 'Try again', onClick: () => { setGate({ s: 'loading' }); setTries((n) => n + 1); } }} />}
    </Page>
  );
}
