'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Field, inputClass } from '@/components/settings/fields';
import type { UserProfileView } from '@/lib/profile/service';

const GENDERS = [
  { value: 'woman', label: 'Woman' },
  { value: 'man', label: 'Man' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'self_described', label: 'Self-described' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

const toForm = (p: UserProfileView) => ({
  location: p.location ?? '',
  gender: p.gender ?? '',
  pronouns: p.pronouns ?? '',
  branch: p.branch ?? '',
  weeklyHours: p.weeklyHours?.toString() ?? '',
});

/** Optional personal details. Saved on their own so a half-typed bio never
 *  blocks them, and the other way round. */
export function PersonalDetailsPanel({ profile }: { profile: UserProfileView }) {
  const [saved, setSaved] = useState(toForm(profile));
  const [form, setForm] = useState(saved);
  const [saving, setSaving] = useState(false);

  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== saved[k]);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const hours = form.weeklyHours.trim();
    if (hours && !(Number.isInteger(Number(hours)) && Number(hours) >= 1 && Number(hours) <= 80)) {
      toast.error('Hours per week must be a whole number from 1 to 80.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: form.location,
          gender: form.gender || null,
          pronouns: form.pronouns,
          branch: form.branch,
          weeklyHours: hours ? Number(hours) : null,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(body.error ?? 'Could not save your details.');
        return;
      }
      const next = toForm((await res.json()) as UserProfileView);
      setSaved(next);
      setForm(next);
      toast.success('Saved');
    } catch {
      toast.error('Could not reach the server.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save}>
      <Panel className="mt-6 space-y-4">
        <PanelTitle>Personal details</PanelTitle>
        <p className="text-[11px] text-[var(--ink-2)]">
          Everything here is optional. Leave a field empty to keep it private.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Location (optional)" htmlFor="location">
            <input
              id="location"
              value={form.location}
              onChange={set('location')}
              maxLength={120}
              className={inputClass}
              placeholder="City, country"
            />
          </Field>

          <Field label="Field of study (optional)" htmlFor="branch">
            <input
              id="branch"
              value={form.branch}
              onChange={set('branch')}
              maxLength={120}
              className={inputClass}
              placeholder="Computer Science"
            />
          </Field>

          <Field label="Gender (optional)" htmlFor="gender">
            <select id="gender" value={form.gender} onChange={set('gender')} className={inputClass}>
              <option value="">Not set</option>
              {GENDERS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Pronouns (optional)" htmlFor="pronouns">
            <input
              id="pronouns"
              value={form.pronouns}
              onChange={set('pronouns')}
              maxLength={40}
              className={inputClass}
              placeholder="she/her, he/him, they/them"
            />
          </Field>

          <Field
            label="Hours per week (optional)"
            htmlFor="weeklyHours"
            hint="How much time you can give North, 1 to 80."
          >
            <input
              id="weeklyHours"
              // Text, not number: a number input reports "" for "1e", which would save as a clear.
              type="text"
              inputMode="numeric"
              aria-describedby="weeklyHours-hint"
              value={form.weeklyHours}
              onChange={set('weeklyHours')}
              className={inputClass}
            />
          </Field>
        </div>

        <button
          type="submit"
          disabled={!dirty || saving}
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold',
            'transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40'
          )}
          style={{ background: 'var(--ink)', color: 'var(--active-fg)' }}
        >
          <Save size={14} />
          {saving ? 'Saving…' : 'Save details'}
        </button>
      </Panel>
    </form>
  );
}
