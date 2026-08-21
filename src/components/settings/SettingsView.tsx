'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { toast } from 'sonner';
import { LogOut, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import type { UserProfileView } from '@/lib/profile/service';

const YEARS = [
  { value: 1, label: '1st year' },
  { value: 2, label: '2nd year' },
  { value: 3, label: '3rd year' },
  { value: 4, label: '4th year' },
  { value: 5, label: 'Graduate' },
];

const inputClass = cn(
  'w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-2 text-sm',
  'text-[var(--text-primary)] placeholder:text-[var(--text-muted)]',
  'outline-none transition-colors focus:border-[var(--accent)]/60'
);

function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-[var(--text-secondary)]">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
}

/**
 * Account settings.
 *
 * `/settings` is linked from the icon rail and the topbar — on every internal
 * screen — and did not exist, so both gears 404'd. It is also the only place
 * with a sign-out control: the one `signOut` call in the codebase lived in a
 * component nothing rendered.
 */
export function SettingsView({ profile }: { profile: UserProfileView }) {
  const [form, setForm] = useState({
    name: profile.name ?? '',
    bio: profile.bio ?? '',
    college: profile.college ?? '',
    year: profile.year ?? 0,
    goal: profile.goal ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(profile);

  const dirty =
    form.name !== (saved.name ?? '') ||
    form.bio !== (saved.bio ?? '') ||
    form.college !== (saved.college ?? '') ||
    form.year !== (saved.year ?? 0) ||
    form.goal !== (saved.goal ?? '');

  /** Written immediately — a privacy switch that needs a separate Save is a
   *  switch people believe they have flipped when they have not. */
  async function toggleLeaderboard() {
    const next = !saved.leaderboardOptIn;
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leaderboardOptIn: next }),
      });
      if (!res.ok) {
        toast.error('Could not change that setting.');
        return;
      }
      setSaved((await res.json()) as UserProfileView);
      toast.success(next ? 'You are on the leaderboard' : 'Removed from the leaderboard');
    } catch {
      toast.error('Could not reach the server.');
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('A name is required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          bio: form.bio.trim() || null,
          college: form.college.trim() || null,
          year: form.year > 0 ? form.year : null,
          goal: form.goal.trim() || null,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(body.error ?? 'Could not save your changes.');
        return;
      }
      setSaved((await res.json()) as UserProfileView);
      toast.success('Saved');
    } catch {
      toast.error('Could not reach the server.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <header className="mb-8">
        <h1 className="font-[family-name:var(--font-oswald)] text-3xl lowercase text-[var(--text-primary)]">
          settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Your account, how North addresses you, and what you are working towards.
        </p>
      </header>

      <form onSubmit={save} className="space-y-6">
        <section
          className="space-y-4 rounded-2xl border p-5"
          style={{ background: 'var(--scene-card)', borderColor: 'var(--scene-card-border)' }}
        >
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Account</h2>

          <Field label="Email" htmlFor="email" hint="Sign-in email. Contact support to change it.">
            <input
              id="email"
              value={profile.email}
              disabled
              className={cn(inputClass, 'cursor-not-allowed opacity-60')}
            />
          </Field>

          <Field label="Name" htmlFor="name">
            <input
              id="name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              maxLength={80}
              className={inputClass}
              required
            />
          </Field>

          <Field label="Bio" htmlFor="bio" hint={`${form.bio.length}/500`}>
            <textarea
              id="bio"
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              maxLength={500}
              rows={3}
              className={cn(inputClass, 'resize-y')}
              placeholder="A line or two about what you are building."
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="College" htmlFor="college">
              <input
                id="college"
                value={form.college}
                onChange={(e) => setForm((f) => ({ ...f, college: e.target.value }))}
                maxLength={120}
                className={inputClass}
              />
            </Field>

            <Field label="Year" htmlFor="year">
              <select
                id="year"
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: Number(e.target.value) }))}
                className={inputClass}
              >
                <option value={0}>Not set</option>
                {YEARS.map((y) => (
                  <option key={y.value} value={y.value}>
                    {y.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field
            label="North star"
            htmlFor="goal"
            hint="What you are aiming at. Onboarding set this; you can change it any time."
          >
            <input
              id="goal"
              value={form.goal}
              onChange={(e) => setForm((f) => ({ ...f, goal: e.target.value }))}
              maxLength={200}
              className={inputClass}
              placeholder="land a frontend internship by June"
            />
          </Field>

          <button
            type="submit"
            disabled={!dirty || saving}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold',
              'transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40'
            )}
            style={{ background: 'var(--text-primary)', color: 'var(--scene-bg)' }}
          >
            <Save size={14} />
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </section>
      </form>

      <section
        className="mt-6 space-y-4 rounded-2xl border p-5"
        style={{ background: 'var(--scene-card)', borderColor: 'var(--scene-card-border)' }}
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Privacy</h2>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-[var(--text-primary)]">Show me on the leaderboard</p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              Off by default. When on, your name, level, XP and streak appear in perch.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={saved.leaderboardOptIn}
            aria-label="Show me on the leaderboard"
            onClick={() => void toggleLeaderboard()}
            className={cn(
              'relative h-6 w-11 shrink-0 rounded-full transition-colors',
              saved.leaderboardOptIn
                ? 'bg-[var(--accent)]'
                : 'bg-[color-mix(in_srgb,var(--text-muted)_35%,transparent)]'
            )}
          >
            <span
              className={cn(
                'absolute top-1 h-4 w-4 rounded-full bg-white transition-transform',
                saved.leaderboardOptIn ? 'translate-x-6' : 'translate-x-1'
              )}
            />
          </button>
        </div>
      </section>

      <section
        className="mt-6 space-y-4 rounded-2xl border p-5"
        style={{ background: 'var(--scene-card)', borderColor: 'var(--scene-card-border)' }}
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Appearance</h2>
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-[var(--text-secondary)]">Theme</p>
          <ThemeToggle />
        </div>
      </section>

      <section
        className="mt-6 space-y-4 rounded-2xl border p-5"
        style={{ background: 'var(--scene-card)', borderColor: 'var(--scene-card-border)' }}
      >
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Session</h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[var(--text-secondary)]">
            Signed in as <span className="text-[var(--text-primary)]">{profile.email}</span>
          </p>
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: '/' })}
            className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-semibold transition-opacity hover:opacity-70"
            style={{ borderColor: 'var(--scene-card-border)', color: 'var(--text-primary)' }}
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </section>
    </div>
  );
}
