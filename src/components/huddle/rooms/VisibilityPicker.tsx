'use client';

import { Globe, GraduationCap, Lock } from 'lucide-react';
import type { Visibility } from '@/lib/huddle/communityHooks';
import { cn } from '@/lib/utils';

const OPTIONS: { value: Visibility; label: string; body: string; icon: typeof Globe }[] = [
  { value: 'OPEN', label: 'Open', body: 'Anyone on North can find it, read it and join.', icon: Globe },
  { value: 'PRIVATE', label: 'Private', body: 'Only members read it. People join with your invite link.', icon: Lock },
  { value: 'COLLEGE', label: 'My college', body: 'Only verified members of your college find it and join.', icon: GraduationCap },
];

/** Who can see and join a community, as three cards. College needs a verified college. */
export function VisibilityPicker({
  value,
  onChange,
  college,
  name = 'visibility',
}: {
  value: Visibility;
  onChange: (v: Visibility) => void;
  /** The caller's verified college, or null (the college card is then disabled). */
  college: string | null;
  name?: string;
}) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-3">
      <legend className="mb-2 text-sm font-medium text-[var(--text-primary)]">Who can join</legend>
      {OPTIONS.map((o) => {
        const disabled = o.value === 'COLLEGE' && !college && value !== 'COLLEGE';
        const Icon = o.icon;
        return (
          <label
            key={o.value}
            className={cn(
              'flex cursor-pointer flex-col gap-1.5 rounded-xl border p-4 transition-colors',
              'border-[var(--scene-card-border)] has-[:checked]:border-[var(--text-primary)]',
              'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--text-primary)]',
              disabled && 'cursor-not-allowed opacity-50'
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              disabled={disabled}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Icon size={15} aria-hidden /> {o.label}
            </span>
            <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {o.value === 'COLLEGE' && college ? `Only verified members of ${college} find it and join.` : o.body}
            </span>
            {disabled && (
              <span className="text-xs text-[var(--text-muted)]">Verify your college in settings first.</span>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}

export const VISIBILITY_LABEL: Record<Visibility, string> = { OPEN: 'Open', PRIVATE: 'Private', COLLEGE: 'College' };
