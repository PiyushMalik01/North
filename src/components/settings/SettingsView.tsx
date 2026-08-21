'use client';

import { useState } from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import { AlertTriangle, LogOut, Moon, Sun, Trash2 } from 'lucide-react';
import { useThemeStore } from '@/store/themeStore';
import { useProgressStore } from '@/store/progressStore';
import { useIdentity } from '@/lib/app/identity';
import { useSnapshot, formatMinutes } from '@/lib/dashboard/metrics';
import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { INK, PASTEL } from '@/components/app/ui/palette';
import { cn } from '@/lib/utils';

/**
 * Settings.
 *
 * Three separate places in the app linked to `/settings` and no such route
 * existed, so the gear icon in the rail, the one in the profile card and the
 * one in the topbar all led to an error page. This is the page they meant:
 * appearance, your account, and an honest account of what North stores about
 * you and how to erase it.
 */
export function SettingsView() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const reset = useProgressStore((s) => s.reset);
  const snap = useSnapshot();
  const { name, signedIn } = useIdentity();
  const { data: session } = useSession();
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <Page>
      <PageHeader
        title="Settings"
        lead="Appearance, your account, and what North keeps about you."
      />

      <Section title="Appearance" hint="Applies to the landing pages and the signed-in app alike.">
        <div
          className="flex flex-wrap items-center gap-2.5 rounded-[24px] p-5"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          {(
            [
              { value: 'light', label: 'Light', icon: Sun },
              { value: 'dark', label: 'Dark', icon: Moon },
            ] as const
          ).map(({ value, label, icon: Icon }) => {
            const active = theme === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                aria-pressed={active}
                className="flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-bold transition-transform hover:scale-[1.03]"
                style={
                  active
                    ? { background: 'var(--active)', color: 'var(--active-fg)' }
                    : { background: 'var(--panel-2)', color: 'var(--ink-2)' }
                }
              >
                <Icon size={14} strokeWidth={2.2} />
                {label}
              </button>
            );
          })}
          <p className="ml-1 max-w-[42ch] text-[12px] leading-[1.45] text-[var(--ink-2)]">
            The signed-in app keeps its warm cream palette in both modes on purpose, so the place
            you study every day never changes shape under you.
          </p>
        </div>
      </Section>

      <Section title="Account">
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-5"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-[var(--ink)]">
              {signedIn ? name || 'Signed in' : 'Not signed in'}
            </p>
            <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
              {signedIn
                ? session?.user?.email ?? 'Your progress syncs to this account.'
                : 'Your progress is saved in this browser only. Sign in to keep it across devices.'}
            </p>
          </div>
          {signedIn ? (
            <button
              type="button"
              onClick={() => void signOut({ callbackUrl: '/' })}
              className="flex items-center gap-2 rounded-full px-4 py-2.5 text-[12.5px] font-bold transition-colors"
              style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
            >
              <LogOut size={14} strokeWidth={2.2} />
              Sign out
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-full px-5 py-2.5 text-[12.5px] font-bold transition-transform hover:scale-105"
              style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
            >
              Sign in
            </Link>
          )}
        </div>
      </Section>

      <Section
        title="Your data"
        hint="Exactly what North is holding for you right now."
      >
        <div
          className="rounded-[24px] p-5"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <DataStat label="XP earned" value={snap.xp.toLocaleString()} />
            <DataStat label="Skills proven" value={`${snap.nodes.done} of ${snap.nodes.total}`} />
            <DataStat label="Lessons finished" value={snap.materials.done} />
            <DataStat label="Time logged" value={formatMinutes(snap.materials.minutesDone)} />
          </dl>

          <div
            className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[18px] p-4"
            style={{ background: PASTEL.salmon.wash }}
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[13px] font-bold" style={{ color: INK }}>
                <AlertTriangle size={14} strokeWidth={2.3} />
                Erase your progress
              </p>
              <p className="mt-1 max-w-[52ch] text-[12px] leading-[1.5]" style={{ color: INK, opacity: 0.7 }}>
                Clears XP, streak, activity history, finished lessons, quests and badges from this
                browser. There is no undo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (confirmingReset) {
                  reset();
                  setConfirmingReset(false);
                } else {
                  setConfirmingReset(true);
                }
              }}
              onBlur={() => setConfirmingReset(false)}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[12.5px] font-bold transition-transform hover:scale-105',
              )}
              style={{
                background: confirmingReset ? '#B4453A' : 'var(--panel)',
                color: confirmingReset ? '#fff' : INK,
              }}
            >
              <Trash2 size={14} strokeWidth={2.2} />
              {confirmingReset ? 'Tap again to erase' : 'Erase'}
            </button>
          </div>
        </div>
      </Section>
    </Page>
  );
}

function DataStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dd className="text-[20px] font-extrabold leading-none tabular-nums text-[var(--ink)]">
        {value}
      </dd>
      <dt className="mt-1.5 text-[10.5px] font-bold uppercase tracking-[0.06em] text-[var(--ink-3)]">
        {label}
      </dt>
    </div>
  );
}
