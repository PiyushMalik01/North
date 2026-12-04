'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { shortDate, type AdminCollege } from '@/lib/admin/colleges';

export interface CollegeActions {
  decide: (college: AdminCollege, status: 'APPROVED' | 'REJECTED') => void;
  addDomain: (college: AdminCollege, domain: string) => Promise<boolean>;
  removeDomain: (college: AdminCollege, domain: string) => void;
  members: (college: AdminCollege) => void;
}

/** One college request or college, with the actions its status allows. */
export function CollegeCard({ college, busy, actions }: { college: AdminCollege; busy: boolean; actions: CollegeActions }) {
  const [domain, setDomain] = useState('');
  const { requestedBy: by } = college;

  return (
    <article
      aria-label={`College ${college.name}`}
      className="space-y-3 rounded-lg border border-border bg-card p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="break-words font-medium">
            {college.name}
            {college.city && <span className="font-normal text-muted-foreground">, {college.city}</span>}
          </p>
          {by && (
            <p className="break-all text-sm text-muted-foreground">
              {by.name ?? '(no name)'} - {by.email}
            </p>
          )}
          <p className="text-xs text-muted-foreground">Created {shortDate(college.createdAt)}</p>
        </div>
        {college.status === 'PENDING' && (
          <div className="flex shrink-0 gap-2">
            <Button size="sm" disabled={busy} onClick={() => actions.decide(college, 'APPROVED')}>
              Approve
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => actions.decide(college, 'REJECTED')}>
              Reject
            </Button>
          </div>
        )}
        {college.status === 'APPROVED' && (
          <Button size="sm" variant="outline" className="shrink-0 self-start" onClick={() => actions.members(college)}>
            Manage members
          </Button>
        )}
      </div>

      {college.status === 'REJECTED' ? (
        <Badge variant="outline">Rejected, domains freed</Badge>
      ) : (
        <ul className="flex flex-wrap gap-2" aria-label="Domains">
          {college.domains.map((d) => (
            <li key={d} className="flex max-w-full items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs">
              <span className="break-all">{d}</span>
              {college.status === 'APPROVED' && (
                <button
                  type="button"
                  aria-label={`Remove ${d}`}
                  disabled={busy}
                  onClick={() => actions.removeDomain(college, d)}
                  className="rounded p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <X className="size-3" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {college.status === 'APPROVED' && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!domain.trim()) return;
            void actions.addDomain(college, domain.trim()).then((ok) => ok && setDomain(''));
          }}
        >
          <Input
            aria-label={`Add a domain to ${college.name}`}
            placeholder="Add a domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="min-w-0 sm:max-w-xs"
          />
          <Button type="submit" size="sm" variant="outline" disabled={busy || !domain.trim()}>
            Add
          </Button>
        </form>
      )}
    </article>
  );
}
