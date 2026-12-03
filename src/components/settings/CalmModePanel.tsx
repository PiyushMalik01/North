'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';

/** Calm mode: saved the moment it is flipped, and put back if the server says no. */
export function CalmModePanel({ initial }: { initial: boolean }) {
  const [calm, setCalm] = useState(initial);
  const [saving, setSaving] = useState(false);

  async function flip() {
    const next = !calm;
    const stored = calm;
    setCalm(next);
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ calmMode: next }),
      });
      if (!res.ok) throw new Error('rejected');
      toast.success(next ? 'Calm mode is on' : 'Calm mode is off');
    } catch {
      setCalm(stored);
      toast.error('Could not change calm mode. It is still ' + (stored ? 'on.' : 'off.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel className="mt-6 space-y-4">
      <PanelTitle>Practice</PanelTitle>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--ink)]">Calm mode</p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-2)]">
            Triples every timer and hides the clock. Same XP. It applies to cards opened from now
            on.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={calm}
          aria-label="Calm mode"
          disabled={saving}
          onClick={() => void flip()}
          className={cn(
            'relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]',
            calm ? 'bg-[var(--active)]' : 'bg-[color-mix(in_srgb,var(--ink-3)_35%,transparent)]'
          )}
        >
          <span
            className={cn(
              'absolute left-0 top-1 h-4 w-4 rounded-full bg-[var(--active-fg)] transition-transform',
              calm ? 'translate-x-6' : 'translate-x-1'
            )}
          />
        </button>
      </div>
    </Panel>
  );
}
