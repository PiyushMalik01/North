'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ExternalLink, FileText } from 'lucide-react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Field, inputClass } from '@/components/settings/fields';
import { SwitchRow } from '@/components/settings/SwitchRow';
import { messageFrom } from '@/lib/platform/sync';
import type { Sharing } from '@/lib/careers/sharing';

const KEY = ['sharing'];

async function send(body: Partial<Sharing>): Promise<Sharing | null> {
  const res = await fetch('/api/profile/sharing', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (!res) {
    toast.error('Could not save - you may be offline.');
    return null;
  }
  if (!res.ok) {
    toast.error(await messageFrom(res, 'Could not save that.'));
    return null;
  }
  return res.json();
}

/** The public handle, the public profile switch and recruiter visibility. */
export function PublicProfilePanel() {
  const qc = useQueryClient();
  const { data } = useQuery<Sharing>({
    queryKey: KEY,
    queryFn: async () => (await fetch('/api/profile/sharing')).json(),
  });
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!data) return null;
  const name = draft ?? data.username ?? '';

  async function save(body: Partial<Sharing>, done: string) {
    setBusy(true);
    const next = await send(body);
    if (next) {
      qc.setQueryData(KEY, next);
      setDraft(null);
      toast.success(done);
    }
    setBusy(false);
  }

  return (
    <Panel className="mt-6 space-y-4">
      <PanelTitle>Public profile</PanelTitle>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save({ username: name }, 'Username saved');
        }}
      >
        <div className="min-w-[200px] flex-1">
          <Field label="Username" htmlFor="sharing-username">
            <input
              id="sharing-username"
              className={inputClass}
              value={name}
              maxLength={24}
              autoComplete="off"
              spellCheck={false}
              placeholder="3 to 24 letters, digits or _"
              onChange={(e) => setDraft(e.target.value.toLowerCase())}
            />
          </Field>
        </div>
        <button
          type="submit"
          disabled={busy || name === (data.username ?? '') || name.trim() === ''}
          className="min-h-[40px] rounded-full bg-[var(--active)] px-4 text-[12.5px] font-bold text-[var(--active-fg)] disabled:opacity-40"
        >
          Save
        </button>
      </form>

      <SwitchRow
        label="Public profile"
        hint={
          data.username
            ? `Anyone with the link sees your name, college, year, bio, proven skills and scores, level and streak. Never your email.`
            : 'Pick a username first.'
        }
        on={data.publicProfile}
        disabled={busy || !data.username}
        onFlip={() =>
          void save(
            { publicProfile: !data.publicProfile },
            data.publicProfile ? 'Profile is private' : 'Profile is public'
          )
        }
      />
      <SwitchRow
        label="Show me to recruiters"
        hint="Recruiters on North can find your public profile by skill. Needs the public profile."
        on={data.recruiterVisible}
        disabled={busy || !data.publicProfile}
        onFlip={() =>
          void save(
            { recruiterVisible: !data.recruiterVisible },
            data.recruiterVisible ? 'Hidden from recruiters' : 'Recruiters can find you'
          )
        }
      />

      <div className="flex flex-wrap gap-2 pt-1">
        {data.publicProfile && data.username && (
          <Link
            href={`/u/${data.username}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--panel-2)] px-3 text-[12px] font-bold text-[var(--ink)]"
          >
            <ExternalLink size={13} aria-hidden /> View public profile
          </Link>
        )}
        <Link
          href="/resume"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--panel-2)] px-3 text-[12px] font-bold text-[var(--ink)]"
        >
          <FileText size={13} aria-hidden /> Printable resume
        </Link>
      </div>
    </Panel>
  );
}
