'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

import { AdminHeader } from '@/components/admin/AdminHeader';
import { AddCollegeDialog } from '@/components/admin/AddCollegeDialog';
import { CollegeCard, type CollegeActions } from '@/components/admin/CollegeCard';
import { CollegeMembersDialog } from '@/components/admin/CollegeMembersDialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { adminGet, adminWrite } from '@/lib/admin/client';
import type { AdminCollege, AdminCollegesResponse, CollegeStatus } from '@/lib/admin/colleges';

const COLLEGES_URL = '/api/admin/colleges';
const TABS: { value: CollegeStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

/** College requests and colleges, one tab per status. */
export default function CollegesManager() {
  const [tab, setTab] = useState<CollegeStatus>('PENDING');
  const [items, setItems] = useState<AdminCollege[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [managing, setManaging] = useState<AdminCollege | null>(null);
  // A response for a tab the admin has already left must not overwrite the current one.
  const latest = useRef(0);
  // The tab on screen now, so a write that finishes later reloads it, not the tab it started on.
  const tabRef = useRef<CollegeStatus>('PENDING');

  const load = useCallback(async (status: CollegeStatus, cursor?: string | null) => {
    const seq = ++latest.current;
    const qs = new URLSearchParams({ status, ...(cursor ? { cursor } : {}) });
    const body = await adminGet<AdminCollegesResponse>(`${COLLEGES_URL}?${qs}`).catch((e: unknown) => {
      if (seq === latest.current) setError(e instanceof Error ? e.message : 'Could not load colleges.');
      return null;
    });
    if (!body || seq !== latest.current) return;
    setError(null);
    setItems((prev) => (cursor && prev ? [...prev, ...body.items] : body.items));
    setNext(body.nextCursor);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setItems(null);
      setNext(null);
      void load(tab);
    }, 0);
    return () => clearTimeout(timer);
  }, [tab, load]);

  // Run one write, stay busy until the list has reloaded, and reload even on a 409 so it is true.
  async function write(college: AdminCollege, body: object, done: string): Promise<boolean> {
    if (busy) return false;
    setBusy(college.id);
    const result = await adminWrite<{ ok: true }>(`${COLLEGES_URL}/${college.id}`, body);
    if (result) toast.success(done);
    await load(tabRef.current);
    setBusy(null);
    return !!result;
  }

  const actions: CollegeActions = {
    decide: (college, status) => {
      if (status === 'REJECTED' && !window.confirm(`Reject ${college.name}? Its domains are freed for other colleges.`)) return;
      void write(college, { action: 'decide', status }, status === 'APPROVED' ? 'College approved' : 'College rejected');
    },
    addDomain: (college, domain) => write(college, { action: 'addDomain', domain }, 'Domain added'),
    removeDomain: (college, domain) => {
      if (!window.confirm(`Remove ${domain} from ${college.name}? People with that email domain can no longer join.`)) return;
      void write(college, { action: 'removeDomain', domain }, 'Domain removed');
    },
    members: setManaging,
  };

  return (
    <div>
      <AdminHeader title="Colleges" description="Decide college requests, manage domains and appoint college admins.">
        <Button size="sm" onClick={() => setAdding(true)}>
          <Plus className="size-4" /> Add college
        </Button>
      </AdminHeader>

      <Tabs value={tab} onValueChange={(v) => {
          tabRef.current = v as CollegeStatus;
          setTab(v as CollegeStatus);
        }}>
        <TabsList className="mb-4">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="space-y-3">
        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
        )}
        {!items && !error && <div className="h-32 animate-pulse rounded-md bg-muted/40" />}
        {items?.length === 0 && (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">Nothing here.</div>
        )}
        {items?.map((c) => (
          <CollegeCard key={c.id} college={c} busy={busy !== null} actions={actions} />
        ))}
        {next && (
          <Button variant="outline" size="sm" onClick={() => void load(tab, next)}>
            Load more
          </Button>
        )}
      </div>

      <AddCollegeDialog open={adding} onOpenChange={setAdding} onCreated={() => void load(tabRef.current)} />
      <CollegeMembersDialog key={managing?.id} college={managing} onClose={() => setManaging(null)} />
    </div>
  );
}
