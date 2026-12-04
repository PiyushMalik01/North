'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import type { MeResponse } from '@/lib/college-content/logic';
import { CohortPanel } from './CohortPanel';
import { PlacementsPanel } from './PlacementsPanel';
import type { AnalyticsResponse } from './types';

type State =
  | { s: 'loading' }
  | { s: 'none' }
  | { s: 'error'; message: string }
  | {
      s: 'ready';
      college: { name: string; slug: string };
      admin: boolean;
      data: AnalyticsResponse;
    };

async function getJson<T>(url: string): Promise<{ status: number; data: T | null }> {
  const res = await fetch(url, { cache: 'no-store' });
  return { status: res.status, data: res.ok ? ((await res.json()) as T) : null };
}

const btn =
  'inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--panel-2)] px-4 text-[12.5px] font-bold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]';

/** The college's placement dashboard: published placement records for every member, cohort numbers for staff. */
export function AnalyticsView() {
  const [state, setState] = useState<State>({ s: 'loading' });

  useEffect(() => {
    let live = true;
    void (async () => {
      const me = await getJson<MeResponse>('/api/colleges/me');
      const m = me.data?.member;
      if (!m || m.status !== 'ACTIVE') return live && setState({ s: 'none' });
      const a = await getJson<AnalyticsResponse>(`/api/colleges/${m.college.slug}/analytics`);
      if (!live) return;
      if (!a.data)
        return setState({ s: 'error', message: `Could not load the dashboard (${a.status}).` });
      setState({ s: 'ready', college: m.college, admin: m.role === 'COLLEGE_ADMIN', data: a.data });
    })().catch(
      () =>
        live && setState({ s: 'error', message: 'Could not reach North. Check your connection.' })
    );
    return () => {
      live = false;
    };
  }, []);

  const ready = state.s === 'ready' ? state : null;
  const exportUrl = (kind: string) =>
    `/api/colleges/${ready?.college.slug}/analytics/export?kind=${kind}`;

  return (
    <Page>
      <PageHeader
        zone="huddle"
        title="Placement dashboard"
        lead={
          ready
            ? `${ready.college.name}: how placements went, and how your students are getting ready.`
            : 'How placements went, and how students are getting ready.'
        }
        actions={
          ready && (
            <div className="flex flex-wrap gap-2">
              {ready.data.placements && (
                <a className={btn} href={exportUrl('placements')} download>
                  <Download size={14} aria-hidden /> Placements CSV
                </a>
              )}
              {ready.admin && (
                <a className={btn} href={exportUrl('cohort')} download>
                  <Download size={14} aria-hidden /> Students CSV
                </a>
              )}
            </div>
          )
        }
      />
      <ZoneTabs />
      {state.s === 'loading' && <Panel className="h-40 animate-pulse">{null}</Panel>}
      {state.s === 'none' && (
        <EmptyState
          title="Join your college first"
          body="The dashboard is for verified members of a college. Join yours from the college tab."
        />
      )}
      {state.s === 'error' && <EmptyState title="Something went wrong" body={state.message} />}
      {ready && (
        <div className="flex flex-col gap-6">
          {ready.data.staff && ready.data.cohort && <CohortPanel c={ready.data.cohort} />}
          {ready.data.placements ? (
            <PlacementsPanel p={ready.data.placements} />
          ) : (
            <EmptyState
              title="No placement records yet"
              body="Placement records appear here once North imports your college's placement data."
            />
          )}
        </div>
      )}
    </Page>
  );
}
