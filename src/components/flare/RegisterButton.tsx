'use client';

import { useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ConfirmDialog, type Confirm } from '@/components/perch/ConfirmDialog';
import { INK } from '@/components/app/ui/palette';
import { ErrorLine } from '@/components/perch/parts';
import { PerchError, describe, perchRequest } from '@/components/perch/api';
import type { EventItem } from './types';

interface Props {
  ev: EventItem;
  /** The card sits on a pastel block (hero) or on the panel. */
  tone?: 'hero' | 'card';
  onChange: (change: Partial<EventItem>) => void;
}

type Outcome = Pick<EventItem, 'registered' | 'registrationCount' | 'spotsLeft'>;

/** Register or, after a confirm, cancel. One call at a time; a 404 or 409 re-reads the event. */
export function RegisterButton({ ev, tone = 'card', onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<Confirm | null>(null);
  const running = useRef(false);
  const fallback = useRef<HTMLDivElement>(null);
  const [now] = useState(() => Date.now());
  const started = new Date(ev.startsAt).getTime() <= now;
  const full = ev.spotsLeft === 0 && !ev.registered;

  async function send(method: 'POST' | 'DELETE') {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      onChange(await perchRequest<Outcome>(`/api/events/${ev.slug}/registration`, { method }));
    } catch (e) {
      setError(describe(e, method === 'POST' ? 'register' : 'cancel your registration'));
      // The server has the truth (full, started, already in, gone): show it.
      if (e instanceof PerchError && (e.status === 409 || e.status === 404)) {
        await perchRequest<{ event: EventItem }>(`/api/events/${ev.slug}`).then((r) => onChange(r.event), () => undefined);
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  const base = 'w-full rounded-full text-[12.5px] font-bold transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-60 enabled:hover:scale-[1.02] min-h-10 px-4';
  const hero = tone === 'hero';
  const quiet = hero ? '' : 'bg-[var(--panel-2)] text-[var(--ink)]';
  const solid = hero ? '' : 'bg-[var(--active)] text-[var(--active-fg)]';
  // On the pastel hero the colours are fixed (dark text), as in the rest of the hero.
  const heroStyle = (on: boolean) => (hero ? (on ? { background: 'rgba(255,255,255,0.8)', color: INK } : { background: INK, color: '#fff' }) : undefined);

  return (
    <div ref={fallback}>
      {ev.registered ? (
        <button
          type="button"
          disabled={busy || started}
          className={cn(base, quiet)}
          style={heroStyle(true)}
          onClick={() =>
            setAsking({
              title: 'Cancel your registration?',
              body: `Your place at ${ev.title} goes back to the pool. You can register again while there is room.`,
              label: 'Cancel registration',
              run: () => send('DELETE'),
            })
          }
        >
          <span className="flex items-center justify-center gap-1.5">
            <Check size={13} strokeWidth={2.6} /> {started ? 'You are in' : 'You are in - cancel'}
          </span>
        </button>
      ) : (
        <button type="button" disabled={busy || full || started} className={cn(base, full || started ? quiet : solid)} style={heroStyle(full || started)} onClick={() => void send('POST')}>
          {busy ? 'Registering...' : full ? 'No places left' : started ? 'Already started' : 'Register'}
        </button>
      )}
      <ErrorLine text={error} />
      <ConfirmDialog confirm={asking} busy={busy} onClose={() => setAsking(null)} fallback={fallback} />
    </div>
  );
}
